import { PRIVY_KEYS } from "#constants.js";
import { PrivyClient } from "@privy-io/node";

export const privyService = new PrivyClient({
  appId: PRIVY_KEYS.appId,
  appSecret: PRIVY_KEYS.appSecret,
});
