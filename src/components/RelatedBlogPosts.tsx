import { useState, useEffect } from "react";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, BookOpen } from "lucide-react";
import { formatDistance } from "date-fns";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  featured_image: string | null;
  published_at: string;
  blog_post_categories?: {
    blog_categories: {
      name: string;
      slug: string;
    } | null;
  }[];
}

interface RelatedBlogPostsProps {
  serviceType?: string;
  maxPosts?: number;
}

const RelatedBlogPosts = ({ serviceType, maxPosts = 3 }: RelatedBlogPostsProps) => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRelatedPosts();
  }, [serviceType]);

  const fetchRelatedPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(maxPosts);

      if (error) {
        console.error('Error fetching related posts:', error);
        return;
      }

      if (data) {
        // Fetch categories for each post
        const postsWithCategories = await Promise.all(
          data.map(async (post) => {
            const { data: categoryData } = await supabase
              .from('blog_post_categories')
              .select('blog_categories!inner(name, slug)')
              .eq('post_id', post.id);

            const categories = categoryData?.map(item => ({
              blog_categories: (item as any).blog_categories
            })) || [];

            return {
              ...post,
              blog_post_categories: categories
            };
          })
        );
        
        setPosts(postsWithCategories as BlogPost[]);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="py-12 bg-muted/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-primary" />
              <h2 className="text-2xl font-bold">Helpful Tips & Guides</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: maxPosts }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <div className="aspect-video bg-muted animate-pulse" />
                <CardHeader className="pb-2">
                  <div className="h-4 bg-muted animate-pulse rounded-sm mb-2" />
                  <div className="h-6 bg-muted animate-pulse rounded-sm" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-4 bg-muted animate-pulse rounded-sm" />
                    <div className="h-4 bg-muted animate-pulse rounded-sm w-3/4" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (posts.length === 0) {
    return null;
  }

  return (
    <section className="py-12 bg-muted/20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <BookOpen className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Helpful Tips & Guides</h2>
          </div>
          <p className="text-muted-foreground">
            Expert advice to help you make the most of your home services
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.map((post) => (
            <Card key={post.id} className="overflow-hidden hover:shadow-md transition-shadow">
              {post.featured_image && (
                <div className="aspect-video overflow-hidden bg-muted">
                  <img
                    src={post.featured_image}
                    alt={post.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    loading="lazy"
                  />
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex flex-wrap gap-2 mb-2">
                  {post.blog_post_categories?.map(({ blog_categories }) => 
                    blog_categories ? (
                      <Badge key={blog_categories.slug} variant="outline" className="text-xs">
                        {blog_categories.name}
                      </Badge>
                    ) : null
                  )}
                </div>
                <CardTitle className="text-base line-clamp-2">
                  <Link
                    to={`/blog/${post.slug}`}
                    className="hover:text-primary transition-colors"
                  >
                    {post.title}
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                  {post.excerpt}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {formatDistance(new Date(post.published_at), new Date(), { addSuffix: true })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RelatedBlogPosts;