import esriConfig from "@arcgis/core/config";
import IdentityManager from "@arcgis/core/identity/IdentityManager";
import OAuthInfo from "@arcgis/core/identity/OAuthInfo";
import Portal from "@arcgis/core/portal/Portal";
import { OAUTH_APP_ID, PORTAL_URL } from "../config";

export interface CurrentUser {
  username: string;
  fullName: string;
  email: string | null;
  thumbnailUrl: string | null;
}

let portalInstance: Portal | null = null;

/**
 * Реєструє OAuthInfo в IdentityManager. Викликати один раз при старті застосунку,
 * ДО будь-яких запитів до Portal/ReFS/WrFS.
 */
export function registerOAuth(): void {
  const info = new OAuthInfo({
    appId: OAUTH_APP_ID,
    portalUrl: PORTAL_URL,
    popup: false, // повноекранний редирект — надійніше працює з корпоративним SSO (SAML/ADFS),
                  // ніж popup, який часто блокується або губить сесію під час SSO-редиректів
    flowType: "auto" // Authorization Code + PKCE у сучасних браузерах
  });
  IdentityManager.registerOAuthInfos([info]);
  esriConfig.portalUrl = PORTAL_URL;
}

/**
 * Перевіряє наявність сесії; якщо немає — ініціює редирект на сторінку логіну Portal,
 * яка сама передає користувача на корпоративний SSO. Проміс не резолвиться в такому
 * разі, бо сторінка перезавантажиться.
 */
export async function ensureSignedIn(): Promise<CurrentUser> {
  await IdentityManager.checkSignInStatus(`${PORTAL_URL}/sharing`).catch(async () => {
    // Немає активної сесії — примусовий логін (редирект на Portal -> SSO -> назад)
    await IdentityManager.getCredential(`${PORTAL_URL}/sharing`);
  });

  portalInstance = new Portal({ url: PORTAL_URL, authMode: "immediate" });
  await portalInstance.load();

  const user = portalInstance.user;
  return {
    username: user?.username ?? "unknown",
    fullName: user?.fullName ?? user?.username ?? "Користувач",
    email: user?.email ?? null,
    thumbnailUrl: user?.thumbnailUrl ?? null
  };
}

export function signOut(): void {
  IdentityManager.destroyCredentials();
  portalInstance = null;
  window.location.reload();
}

export function getPortal(): Portal | null {
  return portalInstance;
}
