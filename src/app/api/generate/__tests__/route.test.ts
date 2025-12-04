/**
 * Tests for the /api/generate route
 * 
 * Test Coverage:
 * - URL validation (invalid URLs, malformed URLs)
 * - Actor run failure scenarios (FAILED, ABORTED, TIMED_OUT status)
 * - Navigation errors (like the ticktok.com issue)
 * - Missing output data
 * - Successful runs
 */

import { POST } from '../route';
import { NextRequest } from 'next/server';

// Mock fetch globally
global.fetch = jest.fn();

describe('POST /api/generate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Set required env var
    process.env.APIFY_TOKEN = 'test-token-123';
  });

  describe('URL Validation', () => {
    it('should reject requests without a URL', async () => {
      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe('Invalid URL');
    });

    it('should reject URLs that do not start with http', async () => {
      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({ url: 'ticktok.com' }),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe('Invalid URL');
    });

    it('should detect common URL typos and suggest corrections', async () => {
      const typos = [
        { typo: 'https://ticktok.com', suggestion: 'tiktok' },
        { typo: 'https://youtubee.com', suggestion: 'youtube' },
        { typo: 'https://gooogle.com', suggestion: 'google' },
        { typo: 'https://facebok.com', suggestion: 'facebook' },
        { typo: 'https://instgram.com', suggestion: 'instagram' },
      ];

      for (const { typo, suggestion } of typos) {
        const request = new NextRequest('http://localhost:3000/api/generate', {
          method: 'POST',
          body: JSON.stringify({ url: typo }),
        });

        const response = await POST(request);
        
        expect(response.status).toBe(400);
        const text = await response.text();
        expect(text).toContain('Did you mean');
        expect(text).toContain(suggestion);
      }
    });

    it('should accept valid http URLs', async () => {
      const mockFetch = global.fetch as jest.Mock;
      
      // Mock successful actor start
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: 'run-123',
            status: 'SUCCEEDED',
            defaultKeyValueStoreId: 'store-123',
            defaultDatasetId: 'dataset-123',
          }
        })
      });
      
      // Mock successful OUTPUT fetch
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          mcpJsonUrl: 'https://example.com/mcp.json',
          previewHtmlUrl: 'https://example.com/preview.html',
        })
      });

      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({ url: 'https://tiktok.com' }),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(200);
    });
  });

  describe('Actor Run Failures', () => {
    it('should handle FAILED actor status gracefully', async () => {
      const mockFetch = global.fetch as jest.Mock;
      
      // Mock actor start with FAILED status
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: 'run-123',
            status: 'FAILED',
            statusMessage: 'Page.evaluate: Execution context was destroyed',
            defaultKeyValueStoreId: 'store-123',
            defaultDatasetId: 'dataset-123',
          }
        })
      });

      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({ url: 'https://valid-example-website.com' }),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toContain('Actor failed');
    });

    it('should handle TIMED_OUT actor status', async () => {
      const mockFetch = global.fetch as jest.Mock;
      
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: 'run-123',
            status: 'TIMED_OUT',
            statusMessage: 'Run exceeded timeout',
            defaultKeyValueStoreId: 'store-123',
            defaultDatasetId: 'dataset-123',
          }
        })
      });

      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({ url: 'https://valid-example-website.com' }),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toContain('timed out');
    });

    it('should handle ABORTED actor status', async () => {
      const mockFetch = global.fetch as jest.Mock;
      
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: 'run-123',
            status: 'ABORTED',
            statusMessage: 'Run was aborted',
            defaultKeyValueStoreId: 'store-123',
            defaultDatasetId: 'dataset-123',
          }
        })
      });

      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({ url: 'https://valid-example-website.com' }),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toContain('Actor was aborted');
    });
  });

  describe('Missing Output Data', () => {
    it('should handle missing MCP URL in response', async () => {
      const mockFetch = global.fetch as jest.Mock;
      
      // Mock successful actor start
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: 'run-123',
            status: 'SUCCEEDED',
            defaultKeyValueStoreId: 'store-123',
            defaultDatasetId: 'dataset-123',
          }
        })
      });
      
      // Mock OUTPUT fetch with missing MCP URL
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          // Missing mcpJsonUrl
          previewHtmlUrl: 'https://example.com/preview.html',
        })
      });

      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({ url: 'https://valid-example-website.com' }),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toContain("didn't return MCP URL");
    });
  });

  describe('Successful Generation', () => {
    it('should successfully generate and return URLs', async () => {
      const mockFetch = global.fetch as jest.Mock;
      
      // Mock successful actor start
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: 'run-123',
            status: 'SUCCEEDED',
            defaultKeyValueStoreId: 'store-123',
            defaultDatasetId: 'dataset-123',
          }
        })
      });
      
      // Mock successful OUTPUT fetch
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          mcpJsonUrl: 'https://example.com/mcp.json',
          previewHtmlUrl: 'https://example.com/preview.html',
        })
      });

      const request = new NextRequest('http://localhost:3000/api/generate', {
        method: 'POST',
        body: JSON.stringify({ url: 'https://valid-example-website.com' }),
      });

      const response = await POST(request);
      
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.mcpUrl).toBe('https://example.com/mcp.json');
      expect(data.previewUrl).toBe('https://example.com/preview.html');
      expect(data.redirectUrl).toContain('/success?mcp=');
    });
  });
});

