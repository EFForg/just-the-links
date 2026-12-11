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
import { getHostPermissions, getPlatformOs } from "./utils.js";

let WELCOME_PAGE_URLS = {
  default: "https://supporters.eff.org/donate/thanks-installing-just-the-links",
  ios: "https://www.eff.org/pages/finish-setting-just-links-ios",
  macos: "https://www.eff.org/pages/finish-setting-just-links"
};

async function openWelcomePageMaybe() {
  if (platform.platform == "safari") {
    let hostPatterns = await getHostPermissions();
    let os = await getPlatformOs();

    if (hostPatterns.length) {
      // Safari and at least some host permissions already granted
      if (os != "ios") {
        // don't show the welcome page on iOS unless we really have to
        chrome.tabs.create({ url: WELCOME_PAGE_URLS.default });
      }
    } else {
      // Safari and no host permissions at all (default state)
      if (os == "ios") {
        chrome.tabs.create({ url: WELCOME_PAGE_URLS.ios });
      } else {
        chrome.tabs.create({ url: WELCOME_PAGE_URLS.macos });
      }
    }

  } else {
    let os = await getPlatformOs();
    if (os != "android") {
      chrome.tabs.create({ url: WELCOME_PAGE_URLS.default });
    }
  }
}

export {
  openWelcomePageMaybe
};
