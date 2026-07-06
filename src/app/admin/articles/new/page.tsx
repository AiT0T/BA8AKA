'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Article, ArticleStatus, ArticleCountByCategory } from '@/app/model/article';
import { Button, Input, Select, Space, Typography, message, Spin, Form } from 'antd';
import { articlesService } from '@/app/business/articles';
import "@/styles/markdown.css";

const { Title, Text } = Typography;
const { Option } = Select;

type ArticleSourceType = NonNullable<Article['sourceType']>;

const SOURCE_OPTIONS: Array<{ value: ArticleSourceType; label: string; placeholder?: string }> = [
  { value: 'local', label: '本站 Markdown' },
  { value: 'feishu', label: '飞书文档/知识库', placeholder: 'https://... 飞书文档或知识库链接' },
  { value: 'wechat', label: '微信公众号文章', placeholder: 'https://mp.weixin.qq.com/...' },
  { value: 'external', label: '其他外部链接', placeholder: 'https://...' },
];

const MarkdownEditor = dynamic(
  () => import('@/components/customMdRender/components/MarkdownEditor').then(mod => ({ default: mod.MarkdownEditor })),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <Spin size="large" tip="正在加载编辑器..." />
      </div>
    )
  }
);

const getDateTimeInputValue = (date = new Date()) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const normalizeDateTime = (value: string) => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

const initialContent = `# 开始编写你的技术文档...`;

export default function NewArticlePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'settings' | 'editor'>('settings');
  const [content, setContent] = useState(initialContent);
  const [categories, setCategories] = useState<ArticleCountByCategory[]>([]);
  const [articleSettings, setArticleSettings] = useState({
    title: '',
    categoryId: '',
    status: ArticleStatus.DRAFT,
    sourceType: 'local' as ArticleSourceType,
    externalUrl: '',
    createdAt: getDateTimeInputValue(),
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await articlesService.getArticleCountByCategory();
        setCategories(response || []);
      } catch (error) {
        message.error('获取分类失败');
      }
    };
    fetchCategories();
  }, []);

  const isExternalArticle = articleSettings.sourceType !== 'local';
  const selectedSource = SOURCE_OPTIONS.find(item => item.value === articleSettings.sourceType);

  const validateSettings = () => {
    if (!articleSettings.title.trim()) {
      message.error('请填写文章标题');
      return false;
    }

    if (!articleSettings.categoryId) {
      message.error('请选择文章分类');
      return false;
    }

    if (!articleSettings.createdAt) {
      message.error('请选择发布时间');
      return false;
    }

    if (isExternalArticle) {
      const externalUrl = articleSettings.externalUrl.trim();
      if (!externalUrl) {
        message.error('请填写文章外链');
        return false;
      }

      if (!/^https?:\/\//i.test(externalUrl)) {
        message.error('文章外链需要以 http:// 或 https:// 开头');
        return false;
      }
    }

    return true;
  };

  const handleStartWriting = () => {
    if (!validateSettings()) return;

    if (content === initialContent) {
      setContent(`# ${articleSettings.title.trim()}\n\n`);
    }

    setMode('editor');
  };

  const saveArticle = async () => {
    if (!validateSettings()) return;

    try {
      setLoading(true);
      const title = articleSettings.title.trim();
      const externalUrl = articleSettings.externalUrl.trim();
      let ossPath = '';
      let articleContent = content;

      if (isExternalArticle) {
        articleContent = `[${title}](${externalUrl})`;
      } else {
        const markdownBlob = new Blob([content], { type: 'text/markdown' });
        const formData = new FormData();
        formData.append('file', markdownBlob, `${Date.now()}.md`);
        formData.append('type', 'tech');

        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadResponse.ok) {
          const error = await uploadResponse.json();
          throw new Error(error.error || '上传文件失败');
        }

        const uploadData = await uploadResponse.json();
        ossPath = uploadData.url;
      }

      const response = await articlesService.createArticle({
        title,
        content: articleContent,
        ossPath,
        categoryId: articleSettings.categoryId,
        status: articleSettings.status,
        sourceType: articleSettings.sourceType,
        externalUrl: isExternalArticle ? externalUrl : undefined,
        createdAt: normalizeDateTime(articleSettings.createdAt),
      });

      if (response) {
        message.success('保存成功');
        router.push('/admin/articles');
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const renderSettings = () => (
    <div className="max-w-4xl mx-auto w-full p-6">
      <div className="mb-6">
        <Title level={3} style={{ marginBottom: 8 }}>新建文章</Title>
        <Text type="secondary">先设置文章信息；如果是飞书、微信公众号或其他外链，可以直接保存为文章卡片。</Text>
      </div>

      <Form layout="vertical" className="bg-white border rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Form.Item label="文章标题" required>
            <Input
              value={articleSettings.title}
              onChange={(e) => setArticleSettings(prev => ({ ...prev, title: e.target.value }))}
              placeholder="请输入文章标题"
            />
          </Form.Item>

          <Form.Item label="文章分类" required>
            <Select
              value={articleSettings.categoryId || undefined}
              onChange={(value) => setArticleSettings(prev => ({ ...prev, categoryId: value }))}
              placeholder="请选择分类"
            >
              {categories.map(category => (
                <Option key={category.categoryId} value={category.categoryId}>
                  {category.categoryName}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="发布时间" required>
            <Input
              type="datetime-local"
              value={articleSettings.createdAt}
              onChange={(e) => setArticleSettings(prev => ({ ...prev, createdAt: e.target.value }))}
            />
          </Form.Item>

          <Form.Item label="文章状态">
            <Select
              value={articleSettings.status}
              onChange={(value) => setArticleSettings(prev => ({ ...prev, status: value }))}
            >
              <Option value={ArticleStatus.DRAFT}>草稿</Option>
              <Option value={ArticleStatus.PUBLISHED}>发布</Option>
            </Select>
          </Form.Item>

          <Form.Item label="文章来源">
            <Select
              value={articleSettings.sourceType}
              onChange={(value: ArticleSourceType) => {
                setArticleSettings(prev => ({ ...prev, sourceType: value, externalUrl: value === 'local' ? '' : prev.externalUrl }));
              }}
            >
              {SOURCE_OPTIONS.map(option => (
                <Option key={option.value} value={option.value}>
                  {option.label}
                </Option>
              ))}
            </Select>
          </Form.Item>

          {isExternalArticle && (
            <Form.Item label="文章外链" required>
              <Input
                value={articleSettings.externalUrl}
                onChange={(e) => setArticleSettings(prev => ({ ...prev, externalUrl: e.target.value }))}
                placeholder={selectedSource?.placeholder || 'https://...'}
              />
            </Form.Item>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button onClick={() => router.push('/admin/articles')} disabled={loading}>
            取消
          </Button>
          {isExternalArticle ? (
            <Button type="primary" onClick={saveArticle} loading={loading}>
              保存外链文章
            </Button>
          ) : (
            <Button type="primary" onClick={handleStartWriting}>
              进入 Markdown 编辑器
            </Button>
          )}
        </div>
      </Form>
    </div>
  );

  const renderEditor = () => (
    <div className="flex flex-col h-screen">
      <div className="flex justify-between items-center px-6 py-3 border-b bg-white shadow-sm">
        <Title level={4} style={{ margin: 0 }}>{articleSettings.title || '新建文章'}</Title>
        <Space>
          <Button onClick={() => setMode('settings')} disabled={loading}>
            返回设置
          </Button>
          <Button onClick={() => router.push('/admin/articles')} disabled={loading}>
            取消
          </Button>
          <Button type="primary" onClick={saveArticle} loading={loading}>
            {loading ? '保存中...' : '保存'}
          </Button>
        </Space>
      </div>

      <div className="flex-1 h-[calc(100vh-57px)]">
        <MarkdownEditor
          initialContent={content}
          onChange={setContent}
        />
      </div>
    </div>
  );

  return mode === 'settings' ? renderSettings() : renderEditor();
}
