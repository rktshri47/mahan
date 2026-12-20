import { lazy, Suspense } from 'react';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRole } from '@/hooks/useUserRole';
import { toast } from "sonner";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Filter,
  Eye,
  Calendar,
  User,
  FileText
} from 'lucide-react';
// The rich-text editor only works in the browser, so it is loaded on demand.
const BlogEditor = lazy(() => import('./BlogEditor'));
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { BlogPost, BlogPostEditor } from '@/types/blog';

const BlogManagement: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin, isProvider } = useUserRole();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [authorFilter, setAuthorFilter] = useState('all');
  const [showEditor, setShowEditor] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPostEditor | null>(null);

  useEffect(() => {
    if (isAdmin || isProvider) {
      fetchPosts();
    }
  }, [isAdmin, isProvider, user]);

  useEffect(() => {
    filterPosts();
  }, [posts, searchTerm, statusFilter, authorFilter]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('blog_posts')
        .select('*')
        .order('created_at', { ascending: false });

      // If not admin, only show user's own posts
      if (!isAdmin && user) {
        query = query.eq('author_id', user.id);
      }

      const { data: postsData, error } = await query;

      if (error) throw error;

      // Fetch author details, categories and tags for each post
      const postsWithDetails = await Promise.all(
        (postsData || []).map(async (post) => {
          const [authorRes, categoriesRes, tagsRes] = await Promise.all([
            supabase
              .from('profiles')
              .select('full_name, email')
              .eq('user_id', post.author_id)
              .maybeSingle(),
            supabase
              .from('blog_post_categories')
              .select('category_id')
              .eq('post_id', post.id),
            supabase
              .from('blog_post_tags')
              .select('tag_id')
              .eq('post_id', post.id)
          ]);

          // Fetch category names
          let categoryNames: Array<{ name: string }> = [];
          if (categoriesRes.data && categoriesRes.data.length > 0) {
            const categoryIds = categoriesRes.data.map(c => c.category_id);
            const { data: catData } = await supabase
              .from('blog_categories')
              .select('name')
              .in('id', categoryIds);
            categoryNames = catData || [];
          }

          // Fetch tag names
          let tagNames: Array<{ name: string }> = [];
          if (tagsRes.data && tagsRes.data.length > 0) {
            const tagIds = tagsRes.data.map(t => t.tag_id);
            const { data: tagData } = await supabase
              .from('blog_tags')
              .select('name')
              .in('id', tagIds);
            tagNames = tagData || [];
          }

          return {
            ...post,
            status: post.status as 'draft' | 'published',
            author: authorRes.data || { full_name: 'Unknown', email: '' },
            categories: categoryNames,
            tags: tagNames
          };
        })
      );

      setPosts(postsWithDetails);
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast.error('Failed to fetch blog posts');
    } finally {
      setLoading(false);
    }
  };

  const filterPosts = () => {
    let filtered = posts;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(post =>
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.excerpt?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.author?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(post => post.status === statusFilter);
    }

    // Author filter (for admins)
    if (authorFilter !== 'all' && isAdmin) {
      filtered = filtered.filter(post => post.author_id === authorFilter);
    }

    setFilteredPosts(filtered);
  };

  const deletePost = async (postId: string) => {
    try {
      // Delete associated categories and tags first
      await Promise.all([
        supabase.from('blog_post_categories').delete().eq('post_id', postId),
        supabase.from('blog_post_tags').delete().eq('post_id', postId)
      ]);

      // Delete the post
      const { error } = await supabase
        .from('blog_posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;

      toast.success('Blog post deleted successfully');
      fetchPosts();
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('Failed to delete blog post');
    }
  };

  const togglePostStatus = async (postId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';
    
    try {
      const { error } = await supabase
        .from('blog_posts')
        .update({ 
          status: newStatus,
          published_at: newStatus === 'published' ? new Date().toISOString() : null
        })
        .eq('id', postId);

      if (error) throw error;

      toast.success(`Post ${newStatus === 'published' ? 'published' : 'saved as draft'}`);
      fetchPosts();
    } catch (error) {
      console.error('Error updating post status:', error);
      toast.error('Failed to update post status');
    }
  };

  const handleEditPost = async (post: BlogPost) => {
    try {
      // Fetch category and tag IDs for the editor
      const [categoriesRes, tagsRes] = await Promise.all([
        supabase
          .from('blog_post_categories')
          .select('category_id')
          .eq('post_id', post.id),
        supabase
          .from('blog_post_tags')
          .select('tag_id')
          .eq('post_id', post.id)
      ]);

      // Convert BlogPost to BlogEditor format
      const editorPost: BlogPostEditor = {
        ...post,
        excerpt: post.excerpt || '',
        meta_description: post.meta_description || '',
        meta_keywords: post.meta_keywords || '',
        categories: categoriesRes.data?.map(c => c.category_id) || [],
        tags: tagsRes.data?.map(t => t.tag_id) || []
      };
      
      setEditingPost(editorPost);
      setShowEditor(true);
    } catch (error) {
      console.error('Error preparing post for editing:', error);
      toast.error('Failed to load post for editing');
    }
  };

  const handleEditorSave = () => {
    setShowEditor(false);
    setEditingPost(null);
    fetchPosts();
  };

  const handleEditorCancel = () => {
    setShowEditor(false);
    setEditingPost(null);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (showEditor) {
    return (
      <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading editor…</div>}>
        <BlogEditor
        post={editingPost || undefined}
        onSave={handleEditorSave}
        onCancel={handleEditorCancel}
      />
      </Suspense>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-pulse text-muted-foreground">Loading blog posts...</div>
      </div>
    );
  }

  const uniqueAuthors = Array.from(
    new Set(posts.map(post => post.author_id))
  ).map(authorId => {
    const post = posts.find(p => p.author_id === authorId);
    return {
      id: authorId,
      name: post?.author?.full_name || 'Unknown Author'
    };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Blog Management</h2>
          <p className="text-muted-foreground">Create, edit, and manage blog posts</p>
        </div>
        <Button onClick={() => setShowEditor(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Post
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search posts by title, content, or author..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
            {isAdmin && (
              <Select value={authorFilter} onValueChange={setAuthorFilter}>
                <SelectTrigger className="w-48">
                  <User className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Author" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Authors</SelectItem>
                  {uniqueAuthors.map((author) => (
                    <SelectItem key={author.id} value={author.id}>
                      {author.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Posts Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                {isAdmin && <TableHead>Author</TableHead>}
                <TableHead>Status</TableHead>
                <TableHead>Categories</TableHead>
                <TableHead>Published</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPosts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 6 : 5} className="text-center py-8">
                    <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground">No blog posts found</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setShowEditor(true)}
                      className="mt-2"
                    >
                      Create your first post
                    </Button>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPosts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium text-foreground">{post.title}</div>
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {post.excerpt || 'No excerpt available'}
                        </div>
                      </div>
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">{post.author?.full_name || 'Unknown'}</div>
                          <div className="text-muted-foreground">{post.author?.email}</div>
                        </div>
                      </TableCell>
                    )}
                    <TableCell>
                      <Badge
                        variant={post.status === 'published' ? 'default' : 'secondary'}
                        className="cursor-pointer"
                        onClick={() => togglePostStatus(post.id, post.status)}
                      >
                        {post.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {post.categories?.slice(0, 2).map((category, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {category.name}
                          </Badge>
                        ))}
                        {post.categories && post.categories.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{post.categories.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {post.published_at ? formatDate(post.published_at) : 'Not published'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {post.status === 'published' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => window.open(`/blog/${post.slug}`, '_blank')}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditPost(post)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Blog Post</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{post.title}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deletePost(post.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default BlogManagement;