import fs from 'fs';
import { jest } from '@jest/globals';
import request from 'supertest';
import { app } from '../dedicated_parents.js';

describe('shop links', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('shows the shop in both menus and the footer', async () => {
    const res = await request(app).get('/members/login');
    expect(res.status).toBe(200);
    expect(res.text.match(/<li><a href="https:\/\/shop\.dedicatedparents\.org">Shop<\/a><\/li>/g)).toHaveLength(3);
  });

  it('has the book cover used on the homepage', () => {
    expect(fs.existsSync(new URL('../static/images/teentantrums-book.webp', import.meta.url))).toBe(true);
  });
});
