// Solo se ejecuta para las direcciones /n/<barberia>:
// muestra la página de la tarjeta del cliente sin cambiar la dirección.
// Todo lo demás lo sirve Cloudflare directo desde la carpeta "web".
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/n/')) {
      url.pathname = '/cliente';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  }
};
