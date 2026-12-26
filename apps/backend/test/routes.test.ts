import request from 'supertest'
import { expect, it } from 'vitest'
import { app } from '../src/app.js'

// Dev 1 · Abdullo. Все закрытые адреса. Новый адрес добавьте в список.
const routes = [
  'GET /auth/me',
  'POST /auth/logout',
  'PATCH /auth/password',
  'GET /me/profile',
  'PATCH /me/profile',
  'GET /profiles/anna',
  'GET /profiles/anna/followers',
  'GET /profiles/anna/following',
  'GET /profiles/anna/posts',
  'GET /profiles/anna/reels',
  'PUT /follows/00000000-0000-4000-8000-000000000000',
  'DELETE /follows/00000000-0000-4000-8000-000000000000',
  'GET /follow-requests',
  'PUT /follow-requests/00000000-0000-4000-8000-000000000000',
  'DELETE /follow-requests/00000000-0000-4000-8000-000000000000',
  'DELETE /me/followers/00000000-0000-4000-8000-000000000000',
  'GET /search/users',
  'GET /me/search-history',
  'DELETE /me/search-history',
  'DELETE /me/search-history/00000000-0000-4000-8000-000000000000',
  'POST /posts',
  'GET /posts/00000000-0000-4000-8000-000000000000',
  'PATCH /posts/00000000-0000-4000-8000-000000000000',
  'DELETE /posts/00000000-0000-4000-8000-000000000000',
  'PUT /posts/00000000-0000-4000-8000-000000000000/archive',
  'DELETE /posts/00000000-0000-4000-8000-000000000000/archive',
  'GET /me/archive',
  'GET /feed',
  'PUT /posts/00000000-0000-4000-8000-000000000000/like',
  'DELETE /posts/00000000-0000-4000-8000-000000000000/like',
  'GET /posts/00000000-0000-4000-8000-000000000000/likes',
  'GET /posts/00000000-0000-4000-8000-000000000000/comments',
  'GET /comments/00000000-0000-4000-8000-000000000000/replies',
  'POST /posts/00000000-0000-4000-8000-000000000000/comments',
  'DELETE /comments/00000000-0000-4000-8000-000000000000',
  'PUT /comments/00000000-0000-4000-8000-000000000000/like',
  'DELETE /comments/00000000-0000-4000-8000-000000000000/like',
  'GET /explore',
  'GET /me/saved',
  'PUT /me/saved/posts/00000000-0000-4000-8000-000000000000',
  'DELETE /me/saved/posts/00000000-0000-4000-8000-000000000000',
  'PUT /me/saved/reels/00000000-0000-4000-8000-000000000000',
  'DELETE /me/saved/reels/00000000-0000-4000-8000-000000000000',
  'GET /stories',
  'GET /stories/users/anna',
  'POST /stories',
  'DELETE /stories/00000000-0000-4000-8000-000000000000',
  'PUT /stories/00000000-0000-4000-8000-000000000000/like',
  'DELETE /stories/00000000-0000-4000-8000-000000000000/like',
  'PUT /stories/00000000-0000-4000-8000-000000000000/view',
  'GET /stories/00000000-0000-4000-8000-000000000000/viewers',
  'GET /me/archive/stories',
  'GET /reels',
  'POST /reels',
  'GET /reels/00000000-0000-4000-8000-000000000000',
  'DELETE /reels/00000000-0000-4000-8000-000000000000',
  'PUT /reels/00000000-0000-4000-8000-000000000000/like',
  'DELETE /reels/00000000-0000-4000-8000-000000000000/like',
  'GET /direct',
  'POST /direct',
  'GET /direct/00000000-0000-4000-8000-000000000000',
  'GET /direct/00000000-0000-4000-8000-000000000000/messages',
  'POST /direct/00000000-0000-4000-8000-000000000000/messages',
  'PUT /direct/00000000-0000-4000-8000-000000000000/read',
  'DELETE /messages/00000000-0000-4000-8000-000000000000',
  'PUT /messages/00000000-0000-4000-8000-000000000000/reaction',
  'DELETE /messages/00000000-0000-4000-8000-000000000000/reaction',
  'GET /notifications',
  'PATCH /notifications/00000000-0000-4000-8000-000000000000/read',
  'POST /media',
  'GET /media/00000000-0000-4000-8000-000000000000',
  'PUT /auth/password',
  'DELETE /me',
  'GET /reels/00000000-0000-4000-8000-000000000000/comments',
  'POST /reels/00000000-0000-4000-8000-000000000000/comments',
  'GET /stories/00000000-0000-4000-8000-000000000000',
  'DELETE /direct/00000000-0000-4000-8000-000000000000',
  'POST /messages/00000000-0000-4000-8000-000000000000/forward',
  'PUT /messages/00000000-0000-4000-8000-000000000000/view',
  'POST /groups',
  'PATCH /groups/00000000-0000-4000-8000-000000000000',
  'POST /groups/00000000-0000-4000-8000-000000000000/members',
  'DELETE /groups/00000000-0000-4000-8000-000000000000/members/00000000-0000-4000-8000-000000000000',
  'GET /tags/dushanbe',
  'GET /search/tags',
  'GET /me/blocked',
  'PUT /me/blocked/00000000-0000-4000-8000-000000000000',
  'DELETE /me/blocked/00000000-0000-4000-8000-000000000000',
  'GET /me/close-friends',
  'PUT /me/close-friends/00000000-0000-4000-8000-000000000000',
  'DELETE /me/close-friends/00000000-0000-4000-8000-000000000000',
  'POST /reports',
  'GET /push',
  'PUT /push',
  'DELETE /push',
  'GET /lives',
  'GET /lives/anna',
  'POST /lives',
  'DELETE /lives/00000000-0000-4000-8000-000000000000',
  'GET /admin/stats',
  'GET /admin/users',
  'PUT /admin/users/00000000-0000-4000-8000-000000000000/ban',
  'DELETE /admin/users/00000000-0000-4000-8000-000000000000',
  'GET /admin/reports',
  'POST /admin/reports/00000000-0000-4000-8000-000000000000/close',
  'GET /admin/reports/00000000-0000-4000-8000-000000000000/media',
]

it.each(routes)('[001-AC7] гость не проходит: %s', async (route) => {
  const [method, path] = route.split(' ')
  const response = await request(app)[method.toLowerCase() as 'get'](`/api${path}`)
  expect(response.status).toBe(401)
  expect(response.body).toEqual({ code: 'UNAUTHORIZED' })
})

it('неизвестный адрес вне /api отвечает 404 в JSON', async () => {
  const response = await request(app).get('/no-such-page').expect(404)
  expect(response.body).toEqual({ code: 'NOT_FOUND' })
})

it('сломанный JSON не роняет сервер', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{')
    .expect(400)
  expect(response.body).toEqual({ code: 'VALIDATION' })
})
