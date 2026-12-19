# 3W Community

A responsive social feed for the 3W full stack internship assignment. Members can register, share text or images, like posts and join conversations. Visitors can browse the public feed.

## Stack

- React and Vite with plain CSS
- Node.js and Express
- MongoDB and Mongoose
- JWT authentication and bcrypt password hashing

The application uses exactly two collections, `users` and `posts`. Likes, commenter identities and images are stored within posts. Images are validated and converted to WebP before storage. Feed responses omit image bytes and comment bodies.

## Local setup

Install Node.js 22 or newer and have a local MongoDB server or an Atlas connection available.

1. Install dependencies from the repository root.

   ```sh
   npm run install:all
   ```

2. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`. Set `MONGODB_URI` to your database connection string and replace `JWT_SECRET` with a random secret of at least 32 characters. Keep secrets out of Git.
3. Start both services.

   ```sh
   npm run dev
   ```

Open http://localhost:5173. The API listens on http://localhost:5000 by default. The frontend reads `VITE_API_URL` and the API reads `CLIENT_ORIGINS` for allowed browser origins.

For an optional local demonstration, set `SEED_PASSWORD` to a password of 8–72 bytes and run `npm run seed --prefix backend`. Seeding only accepts a localhost MongoDB URI and leaves existing accounts and posts intact. The three demo accounts use the supplied password when first created.

## Features and limits

- Usernames contain 3–24 letters, numbers or underscores. Email addresses and usernames are unique without regard to case.
- Passwords must contain at least 8 characters and at most 72 UTF-8 bytes. Sessions expire after one hour and are stored in browser session storage.
- Posts support up to 2,000 characters and one JPEG, PNG or WebP image up to 2 MB. At least text or an image is required.
- Comments support 1–1,000 characters. Each post supports up to 500 comments and 5,000 distinct likes to bound document growth.
- The feed uses newest-first cursor pagination with 15 posts per page. Use the refresh control to retrieve new posts.
- Likes and comments update immediately and roll back if the request fails.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Database readiness |
| POST | `/api/auth/signup` | Register with `username`, `email`, `password` |
| POST | `/api/auth/login` | Log in with `email`, `password` |
| GET | `/api/auth/me` | Get the authenticated user |
| GET | `/api/posts` | Public feed, optional `cursor` query |
| POST | `/api/posts` | Create a post using multipart `text` and/or `image` |
| GET | `/api/posts/:id/image` | Get the post image |
| PUT / DELETE | `/api/posts/:id/like` | Like or unlike a post |
| GET / POST | `/api/posts/:id/comments` | Read comments or add a JSON `text` field |

Signup and login return a user and token. Send `Authorization: Bearer <token>` for authenticated requests. The feed accepts a token to include the current user's like state. Errors return an `error` message.

## Verification

```sh
npm test
npm run build
```

The backend integration test runs when `MONGODB_TEST_URI` is set. Use a test MongoDB server that permits creation and removal of databases. The test creates a uniquely named database and removes it after the test. Without the variable, the integration test is skipped. The GitHub Actions workflow runs it against a MongoDB service.

## Deployment

### MongoDB Atlas

Create a cluster and a dedicated database user with read/write access to the application database. Use the Atlas connection string with a database name such as `3w_community`. Add the Render service's outbound IP ranges to the Atlas network access list. Add your local IP separately if connecting from your machine.

### Render

Connect the public GitHub repository to a new Render web service, or use the included `render.yaml` blueprint. Set the root directory to `backend`, build command to `npm ci` and start command to `npm start`.

Set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, `NODE_ENV=production` and `CLIENT_ORIGINS` to the exact frontend origin. Multiple origins can be comma-separated. Render supplies `PORT`. Check `/health` after deployment. Free instances may sleep during inactivity.

### Vercel

Import the repository into Vercel and set the root directory to `frontend`. Select Vite, use `npm run build` as the build command and `dist` as the output directory. Set `VITE_API_URL` to the HTTPS Render service URL and deploy. Update Render's `CLIENT_ORIGINS` to the resulting Vercel origin and redeploy the API.

Verify signup, login, image posting, likes and comments with two accounts on the live site. Add the GitHub and live URLs to the assignment submission form once verified.

### Reference documentation

- [Vercel monorepos](https://vercel.com/docs/monorepos)
- [Render Express deployment](https://render.com/docs/deploy-node-express-app)
- [Render outbound IP addresses](https://render.com/docs/outbound-ip-addresses)
- [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)
