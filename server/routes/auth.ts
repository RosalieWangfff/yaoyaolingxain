import { Router, type Request, type Response } from 'express';
import { getSupabaseClient } from '../src/storage/database/supabase-client';

const router = Router();

// ========== 认证路由 ==========

// 注册
router.post('/api/auth/register', async (req: Request, res: Response) => {
  const { email, password, name } = req.body as { email: string; password: string; name?: string };
  if (!email || !password) {
    res.status(400).json({ error: '邮箱和密码不能为空' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: '密码至少6位' });
    return;
  }

  const client = getSupabaseClient();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { name: name || email.split('@')[0] } },
  });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({
    user: data.user,
    session: data.session,
  });
});

// 登录
router.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) {
    res.status(400).json({ error: '邮箱和密码不能为空' });
    return;
  }

  const client = getSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });

  if (error) {
    res.status(401).json({ error: error.message });
    return;
  }

  res.json({
    user: data.user,
    session: data.session,
  });
});

// 获取当前用户信息
router.get('/api/auth/me', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: '未登录' });
    return;
  }

  const token = authHeader.substring(7);
  const client = getSupabaseClient(token);
  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    res.status(401).json({ error: '登录已过期' });
    return;
  }

  res.json({ user: data.user });
});

// ========== 作品路由 ==========

// 获取当前用户的所有作品
router.get('/api/works', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: '未登录' });
    return;
  }

  const token = authHeader.substring(7);
  const client = getSupabaseClient(token);
  const { data, error } = await client
    .from('works')
    .select('id, title, shape_name, thumbnail, rarity, created_at')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.json({ works: data });
});

// 获取单个作品详情
router.get('/api/works/:id', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: '未登录' });
    return;
  }

  const token = authHeader.substring(7);
  const client = getSupabaseClient(token);
  const { data, error } = await client
    .from('works')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  if (!data) {
    res.status(404).json({ error: '作品不存在' });
    return;
  }

  res.json({ work: data });
});

// 创建新作品
router.post('/api/works', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: '未登录' });
    return;
  }

  const token = authHeader.substring(7);
  const client = getSupabaseClient(token);
  const body = req.body as {
    title: string;
    shape_name: string;
    profile: number[];
    height_offsets?: number[];
    bands?: unknown;
    result?: unknown;
    thumbnail?: string;
    rarity?: string;
  };

  if (!body.title || !body.shape_name || !body.profile) {
    res.status(400).json({ error: '缺少必填字段' });
    return;
  }

  const { data, error } = await client
    .from('works')
    .insert({
      title: body.title,
      shape_name: body.shape_name,
      profile: body.profile,
      height_offsets: body.height_offsets,
      bands: body.bands,
      result: body.result,
      thumbnail: body.thumbnail,
      rarity: body.rarity,
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.json({ work: data });
});

// 删除作品
router.delete('/api/works/:id', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: '未登录' });
    return;
  }

  const token = authHeader.substring(7);
  const client = getSupabaseClient(token);
  const { error } = await client
    .from('works')
    .delete()
    .eq('id', req.params.id);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.json({ success: true });
});

export default router;
