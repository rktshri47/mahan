export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface BlogTag {
  id: string;
  name: string;
  slug: string;
}

export interface BlogPostAuthor {
  full_name: string | null;
  email: string | null;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  featured_image: string | null;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author_id: string;
  meta_description: string | null;
  meta_keywords: string | null;
  author?: BlogPostAuthor;
  categories?: Array<{ name: string }>;
  tags?: Array<{ name: string }>;
}

export interface BlogPostEditor {
  id?: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featured_image: string | null;
  status: 'draft' | 'published';
  meta_description: string;
  meta_keywords: string;
  categories: string[]; // Category IDs for editing
  tags: string[]; // Tag IDs for editing
}