import { jest } from '@jest/globals';
import request from 'supertest';
import { app } from '../dedicated_parents.js';

it('links to the policies and shows one public email address', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  const res = await request(app).get('/members/login');
  expect(res.text).toContain('href="/page/refund-policy"');
  expect(res.text).toContain('href="/page/privacy-policy"');
  expect(res.text).toContain('mailto:hello@dedicatedparents.org');
  expect(res.text).not.toContain('gmail.com');
});
