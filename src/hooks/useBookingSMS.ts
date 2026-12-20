import { useServerFn } from "@tanstack/react-start";
import { sendBookingSms } from "@/lib/sms.functions";

export interface BookingSMSData {
  phone: string;
  customerName: string;
  bookingReference: string;
  serviceType: string;
  bookingDate: string;
  bookingTime: string;
  address: string;
  type: 'confirmation' | 'provider_assigned' | 'status_update';
  providerName?: string;
  status?: string;
}

export const useBookingSMS = () => {
  const sendSmsFn = useServerFn(sendBookingSms);
  const sendBookingSMS = async (smsData: BookingSMSData) => {
    try {
      // Don't send SMS if phone number is missing
      if (!smsData.phone || smsData.phone.length < 10) {
        console.warn('SMS not sent: Invalid or missing phone number');
        return { success: false, error: 'Invalid phone number' };
      }

      const result = await sendSmsFn({ data: smsData });
      if (!result.success) {
        console.error('SMS sending failed:', result.error);
        return { success: false, error: result.error ?? 'SMS could not be sent' };
      }
      return { success: true };
    } catch (error) {
      console.error('SMS sending error:', error);
      return { success: false, error: String(error) };
    }
  };

  const sendBookingConfirmation = async (bookingData: {
    phone: string;
    customerName: string;
    bookingReference: string;
    serviceType: string;
    bookingDate: string;
    bookingTime: string;
    address: string;
  }) => {
    return sendBookingSMS({
      ...bookingData,
      type: 'confirmation'
    });
  };

  const sendProviderAssigned = async (bookingData: {
    phone: string;
    customerName: string;
    bookingReference: string;
    serviceType: string;
    bookingDate: string;
    bookingTime: string;
    address: string;
    providerName: string;
  }) => {
    return sendBookingSMS({
      ...bookingData,
      type: 'provider_assigned'
    });
  };

  const sendStatusUpdate = async (bookingData: {
    phone: string;
    customerName: string;
    bookingReference: string;
    serviceType: string;
    bookingDate: string;
    bookingTime: string;
    address: string;
    status: string;
  }) => {
    return sendBookingSMS({
      ...bookingData,
      type: 'status_update'
    });
  };

  return {
    sendBookingSMS,
    sendBookingConfirmation,
    sendProviderAssigned,
    sendStatusUpdate
  };
};