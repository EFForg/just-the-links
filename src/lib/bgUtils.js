/*
 * This file is part of Just the Links
 * Copyright (C) 2026 Electronic Frontier Foundation
 *
 * Just the Links is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3 as
 * published by the Free Software Foundation.
 *
 * Just the Links is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Just the Links.  If not, see <http://www.gnu.org/licenses/>.
 */

import platform from "./platform.js";
import { hasHostPermissions, getPlatformInfo } from "./utils.js";

let WELCOME_PAGE_URLS = {
  basic: "https://supporters.eff.org/donate/thanks-installing-just-the-links",
  ios: "https://www.eff.org/pages/finish-setting-just-links-ios",
  macos: "https://www.eff.org/pages/finish-setting-just-links"
};

async function openWelcomePageMaybe() {
  if (platform.platform == "safari") {
    let has_google_bing_permissions = await hasHostPermissions();

    if (!has_google_bing_permissions) {
      let platformInfo = await getPlatformInfo();

      if (platformInfo.os == "ios") {
        chrome.tabs.create({ url: WELCOME_PAGE_URLS.ios });
      } else {
        chrome.tabs.create({ url: WELCOME_PAGE_URLS.macos });
      }
    }

  } else {
    let platformInfo = await getPlatformInfo();
    if (platformInfo.os != "android") {
      chrome.tabs.create({ url: WELCOME_PAGE_URLS.basic });
    }
  }
}

export {
  openWelcomePageMaybe
};
