// The door of the server for notifications. It runs at Cloudflare; all the work is done in post.js.

import { Post } from './post.js';

const office = (env) => env.POST.get(env.POST.idFromName('all'));

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/tick') return new Response('Not found', { status: 404 }); // only for the clock below
    return office(env).fetch(request);
  },
  // Every minute, see wrangler.jsonc.
  async scheduled(event, env) {
    await office(env).fetch('https://post/tick');
  },
};

// There is only one of it, with a small store of its own.
export class PostOffice {
  constructor(state, env) {
    const run = (text, ...values) => state.storage.sql.exec(text, ...values).toArray();
    this.post = new Post({ run, site: env.SITE, fetch: (...a) => fetch(...a) });
  }

  fetch(request) {
    return this.post.answer(request);
  }
}
