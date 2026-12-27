import { jest } from '@jest/globals';
import request from 'supertest';
import { app } from '../dedicated_parents.js';
import Members from '../models/members.js';

describe('GET /members/signup', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('sends applicants to the membership form', async () => {
    const res = await request(app).get('/members/signup');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('https://forms.gle/BrmNE4c452D2FcwD9');
  });

  it('keeps the registration page for invited members', async () => {
    jest.spyOn(Members, 'findOne').mockResolvedValue({ status: 'invited', email: 'sara@example.com', name: 'Sara' });
    const res = await request(app).get('/members/signup?token=abc');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Complete Your Registration');
    expect(res.text).toContain('sara@example.com');
  });
});
