CREATE TABLE public.provider_payout_accounts (
  provider_id uuid PRIMARY KEY REFERENCES public.service_providers(id) ON DELETE CASCADE,
  account_holder_name text NOT NULL,
  bank_name text,
  account_number text,
  ifsc text,
  upi_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (account_number IS NOT NULL OR upi_id IS NOT NULL)
);
GRANT SELECT ON public.provider_payout_accounts TO authenticated;
GRANT ALL ON public.provider_payout_accounts TO service_role;
ALTER TABLE public.provider_payout_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY provider_payout_accounts_select ON public.provider_payout_accounts
  FOR SELECT TO authenticated
  USING (provider_id IN (SELECT sp.id FROM public.service_providers sp WHERE sp.user_id = (SELECT auth.uid()))
         OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE INDEX provider_payout_accounts_status_idx ON public.provider_payout_accounts (status);
CREATE TRIGGER update_provider_payout_accounts_updated_at BEFORE UPDATE ON public.provider_payout_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.wallet_payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  payout_method text NOT NULL CHECK (payout_method IN ('bank','upi')),
  payee_name text NOT NULL,
  bank_name text,
  account_number text,
  ifsc text,
  upi_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','rejected','cancelled')),
  reference text,
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  ledger_entry_id uuid REFERENCES public.wallet_ledger(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.wallet_payout_requests TO authenticated;
GRANT ALL ON public.wallet_payout_requests TO service_role;
ALTER TABLE public.wallet_payout_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallet_payout_requests_select ON public.wallet_payout_requests
  FOR SELECT TO authenticated
  USING (provider_id IN (SELECT sp.id FROM public.service_providers sp WHERE sp.user_id = (SELECT auth.uid()))
         OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE INDEX wallet_payout_requests_provider_idx ON public.wallet_payout_requests (provider_id, created_at DESC);
CREATE INDEX wallet_payout_requests_pending_idx ON public.wallet_payout_requests (created_at) WHERE status = 'pending';
CREATE INDEX wallet_payout_requests_ledger_idx ON public.wallet_payout_requests (ledger_entry_id);
CREATE UNIQUE INDEX wallet_payout_requests_paid_reference_key ON public.wallet_payout_requests (lower(reference)) WHERE status = 'paid';
CREATE TRIGGER update_wallet_payout_requests_updated_at BEFORE UPDATE ON public.wallet_payout_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE FUNCTION public.save_provider_payout_account(
  p_account_holder_name text, p_bank_name text, p_account_number text, p_ifsc text, p_upi_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_provider uuid;
  v_holder text := btrim(coalesce(p_account_holder_name, ''));
  v_bank text := NULLIF(btrim(coalesce(p_bank_name, '')), '');
  v_account text := NULLIF(regexp_replace(coalesce(p_account_number, ''), '\s', '', 'g'), '');
  v_ifsc text := NULLIF(upper(btrim(coalesce(p_ifsc, ''))), '');
  v_upi text := NULLIF(lower(btrim(coalesce(p_upi_id, ''))), '');
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT id INTO v_provider FROM service_providers WHERE user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Provider not found'; END IF;
  IF length(v_holder) < 2 THEN RAISE EXCEPTION 'Enter the account holder name'; END IF;
  IF v_account IS NULL AND v_upi IS NULL THEN
    RAISE EXCEPTION 'Add a bank account or a UPI ID';
  END IF;
  IF v_account IS NOT NULL OR v_bank IS NOT NULL OR v_ifsc IS NOT NULL THEN
    IF v_bank IS NULL OR length(v_bank) < 2 THEN RAISE EXCEPTION 'Enter the bank name'; END IF;
    IF v_account IS NULL OR v_account !~ '^[0-9]{9,18}$' THEN RAISE EXCEPTION 'Account number must be 9 to 18 digits'; END IF;
    IF v_ifsc IS NULL OR v_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$' THEN RAISE EXCEPTION 'Enter a valid IFSC code'; END IF;
  END IF;
  IF v_upi IS NOT NULL AND v_upi !~ '^[a-z0-9._-]{2,}@[a-z][a-z0-9]{1,}$' THEN
    RAISE EXCEPTION 'Enter a valid UPI ID';
  END IF;
  IF EXISTS (SELECT 1 FROM wallet_payout_requests WHERE provider_id = v_provider AND status = 'pending') THEN
    RAISE EXCEPTION 'Payout details cannot be changed while a payout request is waiting';
  END IF;

  INSERT INTO provider_payout_accounts (provider_id, account_holder_name, bank_name, account_number, ifsc, upi_id)
  VALUES (v_provider, v_holder, v_bank, v_account, v_ifsc, v_upi)
  ON CONFLICT (provider_id) DO UPDATE
  SET account_holder_name = EXCLUDED.account_holder_name, bank_name = EXCLUDED.bank_name,
      account_number = EXCLUDED.account_number, ifsc = EXCLUDED.ifsc, upi_id = EXCLUDED.upi_id,
      status = 'pending', admin_notes = NULL, reviewed_by = NULL, reviewed_at = NULL;
  RETURN TRUE;
END $$;

CREATE FUNCTION public.admin_review_payout_account(p_provider_id uuid, p_verified boolean, p_notes text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF NOT coalesce(p_verified, false) AND length(btrim(coalesce(p_notes, ''))) < 3 THEN
    RAISE EXCEPTION 'Give a reason for rejecting the payout details';
  END IF;
  UPDATE provider_payout_accounts
  SET status = CASE WHEN coalesce(p_verified, false) THEN 'verified' ELSE 'rejected' END,
      admin_notes = NULLIF(btrim(coalesce(p_notes, '')), ''), reviewed_by = auth.uid(), reviewed_at = now()
  WHERE provider_id = p_provider_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payout details not found'; END IF;
  RETURN TRUE;
END $$;

CREATE FUNCTION public.provider_request_payout(p_amount numeric, p_method text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_provider uuid;
  v_w RECORD;
  v_acc provider_payout_accounts%ROWTYPE;
  v_min numeric;
  v_pending numeric;
  v_available numeric;
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT id INTO v_provider FROM service_providers WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Provider not found'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount <> round(p_amount, 2) THEN
    RAISE EXCEPTION 'Enter a valid amount';
  END IF;

  SELECT balance, min_balance_override, status INTO v_w
  FROM provider_wallets WHERE provider_id = v_provider FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Your wallet is not active yet'; END IF;
  IF v_w.status = 'frozen' THEN RAISE EXCEPTION 'Your wallet is on hold. Please contact the admin.'; END IF;

  SELECT * INTO v_acc FROM provider_payout_accounts WHERE provider_id = v_provider;
  IF NOT FOUND OR v_acc.status <> 'verified' THEN
    RAISE EXCEPTION 'Add your payout details and wait for the admin to verify them';
  END IF;
  IF p_method = 'bank' THEN
    IF v_acc.account_number IS NULL THEN RAISE EXCEPTION 'No bank account saved in your payout details'; END IF;
  ELSIF p_method = 'upi' THEN
    IF v_acc.upi_id IS NULL THEN RAISE EXCEPTION 'No UPI ID saved in your payout details'; END IF;
  ELSE
    RAISE EXCEPTION 'Choose bank transfer or UPI';
  END IF;

  SELECT min_balance INTO v_min FROM wallet_settings LIMIT 1;
  v_min := COALESCE(v_w.min_balance_override, v_min, 0);
  SELECT COALESCE(sum(amount), 0) INTO v_pending
  FROM wallet_payout_requests WHERE provider_id = v_provider AND status = 'pending';
  v_available := GREATEST(0, v_w.balance - v_min - v_pending);
  IF p_amount > v_available THEN
    RAISE EXCEPTION 'You can withdraw up to Rs %. The minimum balance of Rs % stays in the wallet.', v_available, v_min;
  END IF;

  INSERT INTO wallet_payout_requests (provider_id, amount, payout_method, payee_name, bank_name, account_number, ifsc, upi_id)
  VALUES (v_provider, p_amount, p_method, v_acc.account_holder_name,
          CASE WHEN p_method = 'bank' THEN v_acc.bank_name END,
          CASE WHEN p_method = 'bank' THEN v_acc.account_number END,
          CASE WHEN p_method = 'bank' THEN v_acc.ifsc END,
          CASE WHEN p_method = 'upi' THEN v_acc.upi_id END)
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE FUNCTION public.provider_cancel_payout(p_request_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  UPDATE wallet_payout_requests r
  SET status = 'cancelled', reviewed_at = now()
  WHERE r.id = p_request_id AND r.status = 'pending'
    AND r.provider_id IN (SELECT id FROM service_providers WHERE user_id = auth.uid());
  IF NOT FOUND THEN RAISE EXCEPTION 'Only your own waiting payout request can be cancelled'; END IF;
  RETURN TRUE;
END $$;

CREATE FUNCTION public.admin_review_payout(p_request_id uuid, p_paid boolean, p_reference text DEFAULT NULL, p_notes text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_req wallet_payout_requests%ROWTYPE;
  v_w RECORD;
  v_min numeric;
  v_entry uuid;
  v_ref text := NULLIF(btrim(coalesce(p_reference, '')), '');
  v_notes text := NULLIF(btrim(coalesce(p_notes, '')), '');
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;

  SELECT * INTO v_req FROM wallet_payout_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payout request not found'; END IF;
  IF v_req.status <> 'pending' THEN RAISE EXCEPTION 'This payout request has already been closed'; END IF;

  IF coalesce(p_paid, false) THEN
    IF v_ref IS NULL OR length(v_ref) < 4 THEN
      RAISE EXCEPTION 'Enter the transfer reference (UTR) number';
    END IF;
    IF EXISTS (SELECT 1 FROM wallet_payout_requests WHERE status = 'paid' AND lower(reference) = lower(v_ref)) THEN
      RAISE EXCEPTION 'This reference number is already used for another payout';
    END IF;
    SELECT balance, min_balance_override, status INTO v_w
    FROM provider_wallets WHERE provider_id = v_req.provider_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found'; END IF;
    IF v_w.status = 'frozen' THEN RAISE EXCEPTION 'This wallet is on hold. Remove the hold before paying out.'; END IF;
    SELECT min_balance INTO v_min FROM wallet_settings LIMIT 1;
    v_min := COALESCE(v_w.min_balance_override, v_min, 0);
    IF v_w.balance - v_req.amount < v_min THEN
      RAISE EXCEPTION 'The wallet balance is no longer enough for this payout. Reject it or ask the provider to request less.';
    END IF;
    v_entry := wallet_post_entry(v_req.provider_id, 'payout_debit', -v_req.amount, NULL, v_ref,
                                 COALESCE(v_notes, 'Payout by ' || CASE WHEN v_req.payout_method = 'upi' THEN 'UPI' ELSE 'bank transfer' END),
                                 auth.uid());
  ELSE
    IF v_notes IS NULL OR length(v_notes) < 3 THEN
      RAISE EXCEPTION 'Give a reason for rejecting the payout';
    END IF;
  END IF;

  UPDATE wallet_payout_requests
  SET status = CASE WHEN coalesce(p_paid, false) THEN 'paid' ELSE 'rejected' END,
      reference = CASE WHEN coalesce(p_paid, false) THEN v_ref END,
      admin_notes = v_notes, reviewed_by = auth.uid(), reviewed_at = now(), ledger_entry_id = v_entry
  WHERE id = p_request_id;
  RETURN TRUE;
END $$;

REVOKE EXECUTE ON FUNCTION public.save_provider_payout_account(text, text, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_payout_account(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.provider_request_payout(numeric, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.provider_cancel_payout(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_payout(uuid, boolean, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_provider_payout_account(text, text, text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_review_payout_account(uuid, boolean, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.provider_request_payout(numeric, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.provider_cancel_payout(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_review_payout(uuid, boolean, text, text) TO authenticated, service_role;