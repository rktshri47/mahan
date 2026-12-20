import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useParams, Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, User, ArrowLeft, Share2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { formatDistance } from "date-fns";
import { toast } from "sonner";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  featured_image: string | null;
  published_at: string;
  meta_description: string | null;
  meta_keywords: string | null;
  author_id: string;
  profiles?: {
    full_name: string | null;
  } | null;
  blog_post_categories?: {
    blog_categories: {
      name: string;
      slug: string;
    } | null;
  }[];
  blog_post_tags?: {
    blog_tags: {
      name: string;
      slug: string;
    } | null;
  }[];
}

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (slug) {
      fetchPost();
    }
  }, [slug]);

  const fetchPost = async () => {
    try {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .single();

      if (error) {
        console.error('Error fetching post:', error);
        return;
      }

      // Fetch profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', data.author_id)
        .maybeSingle();

      // Fetch categories with proper join
      const { data: categoryData } = await supabase
        .from('blog_post_categories')
        .select('blog_categories!inner(name, slug)')
        .eq('post_id', data.id);

      // Fetch tags with proper join
      const { data: tagData } = await supabase
        .from('blog_post_tags')
        .select('blog_tags!inner(name, slug)')
        .eq('post_id', data.id);

      // Transform the data to match our interface
      const categories = categoryData?.map(item => ({
        blog_categories: (item as any).blog_categories
      })) || [];

      const tags = tagData?.map(item => ({
        blog_tags: (item as any).blog_tags
      })) || [];

      const postWithRelations = {
        ...data,
        profiles: profile,
        blog_post_categories: categories,
        blog_post_tags: tags
      };

      setPost(postWithRelations as BlogPost);

      // Fetch related posts
      const { data: related } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('status', 'published')
        .neq('id', data.id)
        .limit(3);

      if (related) {
        const relatedWithProfiles = await Promise.all(
          related.map(async (relatedPost) => {
            const { data: relatedProfile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('user_id', relatedPost.author_id)
              .maybeSingle();

            return {
              ...relatedPost,
              profiles: relatedProfile,
              blog_post_categories: [],
              blog_post_tags: []
            };
          })
        );
        setRelatedPosts(relatedWithProfiles as BlogPost[]);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        const shareText = post?.excerpt || post?.meta_description;
        await navigator.share({
          ...(post?.title ? { title: post.title } : {}),
          ...(shareText ? { text: shareText } : {}),
          url: window.location.href,
        });
        toast.success("Content shared successfully!");
      } catch (error) {
        // If sharing fails, fall back to clipboard
        try {
          await navigator.clipboard.writeText(window.location.href);
          toast.success("Link copied to clipboard!");
        } catch (clipboardError) {
          toast.error("Unable to share or copy link");
        }
      }
    } else {
      // Fallback to copying URL
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Link copied to clipboard!");
      } catch (error) {
        toast.error("Unable to copy link to clipboard");
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Skeleton className="h-8 w-24 mb-6" />
            <Skeleton className="h-12 w-3/4 mb-4" />
            <Skeleton className="h-4 w-1/2 mb-8" />
            <Skeleton className="h-64 w-full mb-8" />
            <div className="space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-2xl font-bold mb-4">Post Not Found</h1>
            <p className="text-muted-foreground mb-6">
              The blog post you're looking for doesn't exist or has been removed.
            </p>
            <Button asChild>
              <Link to="/blog">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Blog
              </Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <Button variant="ghost" size="sm" className="mb-6" asChild>
            <Link to="/blog">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Blog
            </Link>
          </Button>

          {/* Article Header */}
          <article>
            <header className="mb-8">
              {/* Categories */}
              <div className="flex flex-wrap gap-2 mb-4">
                {post.blog_post_categories?.map(({ blog_categories }) => 
                  blog_categories ? (
                    <Badge key={blog_categories.slug} variant="secondary">
                      {blog_categories.name}
                    </Badge>
                  ) : null
                )}
              </div>

              {/* Title */}
              <h1 className="text-4xl font-bold mb-4">{post.title}</h1>

              {/* Meta Info */}
              <div className="flex items-center justify-between flex-wrap gap-4 text-muted-foreground mb-6">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    <span>{post.profiles?.full_name || 'Admin'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {formatDistance(new Date(post.published_at), new Date(), { addSuffix: true })}
                    </span>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={handleShare}>
                  <Share2 className="mr-2 h-4 w-4" />
                  Share
                </Button>
              </div>

              {/* Featured Image */}
              {post.featured_image && (
                <div className="aspect-video overflow-hidden rounded-lg mb-8 bg-muted">
                  <img
                    src={post.featured_image}
                    alt={post.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    loading="lazy"
                  />
                </div>
              )}
            </header>

            {/* Content */}
            <div className="prose prose-lg max-w-none mb-8">
              <div 
                dangerouslySetInnerHTML={{ __html: post.content.replace(/\n/g, '<br>') }}
                className="whitespace-pre-wrap"
              />
            </div>

            {/* Tags */}
            {post.blog_post_tags && post.blog_post_tags.length > 0 && (
              <div className="border-t pt-6 mb-8">
                <h3 className="text-sm font-semibold mb-3">Tags:</h3>
                <div className="flex flex-wrap gap-2">
                  {post.blog_post_tags.map(({ blog_tags }) => 
                    blog_tags ? (
                      <Badge key={blog_tags.slug} variant="outline">
                        {blog_tags.name}
                      </Badge>
                    ) : null
                  )}
                </div>
              </div>
            )}
          </article>

          {/* Related Posts */}
          {relatedPosts.length > 0 && (
            <section className="border-t pt-8">
              <h2 className="text-2xl font-bold mb-6">Related Articles</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedPosts.map((relatedPost) => (
                  <Card key={relatedPost.id} className="overflow-hidden hover:shadow-md transition-shadow">
                    {relatedPost.featured_image && (
                      <div className="aspect-video overflow-hidden bg-muted">
                        <img
                          src={relatedPost.featured_image}
                          alt={relatedPost.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          loading="lazy"
                        />
                      </div>
                    )}
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base line-clamp-2">
                        <Link
                          to={`/blog/${relatedPost.slug}`}
                          className="hover:text-primary transition-colors"
                        >
                          {relatedPost.title}
                        </Link>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                        {relatedPost.excerpt || relatedPost.content.substring(0, 100) + '...'}
                      </p>
                      <div className="text-xs text-muted-foreground">
                        {formatDistance(new Date(relatedPost.published_at), new Date(), { addSuffix: true })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const Route = createFileRoute("/blog/$slug")({
  head: () => ({
    meta: [
      { title: "Blog article | Mangal Hands" },
      { name: "description", content: "Read home care tips and guides from the Mangal Hands team." },
      { property: "og:title", content: "Blog article | Mangal Hands" },
      { property: "og:description", content: "Read home care tips and guides from the Mangal Hands team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BlogPost,
});
