import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { CFP_COOKIE_MAX_AGE } from "../lib/auth/constants";
import { getCookieKeyValue, sha256 } from "../lib/auth/utils";
import { PRIVATE_RESPONSE_HEADERS } from "../lib/http/private-response";

export const prerender = false;

export const POST: APIRoute = async ({ request, redirect }) => {
  const formData = await request.formData();
  const rawPassword = formData.get("password");
  const rawRedirect = formData.get("redirect");
  const password = typeof rawPassword === "string" ? rawPassword : undefined;
  const redirectPath = typeof rawRedirect === "string" && rawRedirect ? rawRedirect : "/";

  // Validate redirect is same-origin to prevent open redirects
  try {
    const redirectUrl = new URL(redirectPath, request.url);
    if (redirectUrl.origin !== new URL(request.url).origin) {
      return redirect("/login");
    }
  } catch {
    // If URL parsing fails, redirect must be relative path
    if (!redirectPath.startsWith("/")) {
      return redirect("/login");
    }
  }

  if (!password) {
    return redirect(`/login?error=1&redirect=${encodeURIComponent(redirectPath)}`);
  }

  const cfpPassword = env.CFP_PASSWORD || process.env.CFP_PASSWORD;

  if (!cfpPassword) {
    return redirect(redirectPath);
  }

  const hashedPassword = await sha256(password);
  const hashedCfpPassword = await sha256(cfpPassword);

  if (hashedPassword === hashedCfpPassword) {
    const cookieKeyValue = await getCookieKeyValue(cfpPassword);
    return new Response(JSON.stringify({ success: true, redirect: redirectPath }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": `${cookieKeyValue}; Max-Age=${CFP_COOKIE_MAX_AGE}; Path=/; SameSite=Strict; HttpOnly; Secure`,
        ...PRIVATE_RESPONSE_HEADERS,
        Location: redirectPath,
      },
    });
  }

  return new Response(JSON.stringify({ success: false, error: "Invalid password" }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      ...PRIVATE_RESPONSE_HEADERS,
    },
  });
};
