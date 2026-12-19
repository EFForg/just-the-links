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

import managed from "./lib/managed.js";
import platform from "./lib/platform.js";
import storage from "./lib/storage.js";
import { openWelcomePageMaybe } from "./lib/bgUtils.js";
import { debounce, getPlatformOs, shouldShowPermissionsPrompt, syncRulesets } from "./lib/utils.js";

let ext = {
  initialized: false,
  isFirstRun: false,
  isUpdate: false,
  startTime: Date.now(),
  showPermissionsPrompt: false,
};

/**
 * @param {Object} userPrefs
 */
let syncState = debounce(async function (userPrefs) {
  // we don't want to proceed if saving to extension storage fails
  await storage.saveStore({
    userPrefs
  });

  await syncRulesets(userPrefs);

  // reload if on Google or Bing
  chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  }, function (tabs) {
    // if URL is present, it must be a page we have host permissions on
    if (tabs && tabs[0] && tabs[0].url) {
      let url = tabs[0].url,
        google = url.startsWith('https://www.google.com/'),
        bing = url.startsWith('https://www.bing.com/');

      if (google || bing) {
        let urlObj = new URL(url);

        if (!userPrefs.enabled) {
          let params = new URLSearchParams(urlObj.search);
          if (google) {
            // Google also uses tbs for search filters such as
            // "Past 24 hours" and "Verbatim"; remove only our value
            if (params.get('tbs') === '1') {
              params.delete('tbs');
            }
          } else if (bing) {
            params.delete('noAI');
          }
          urlObj.search = params.toString();
        }

        chrome.tabs.update(tabs[0].id, { url: urlObj.toString() });
      }
    }
  });

}, 1000);

function onMessage(request, sender, sendResponse) {
  if (!sender.origin || (sender.origin.toLowerCase() + '/' !== chrome.runtime.getURL('').toLowerCase())) {
    return sendResponse();
  }

  if (!ext.initialized) {
    if ((Date.now() - ext.startTime) > 15000) {
      // too much time elapsed for this to be a normal initialization,
      // give up to avoid an infinite loop
      console.error("Initialization failed");
      return sendResponse();
    }
    setTimeout(function () {
      onMessage(request, sender, sendResponse);
    }, 50);
    // indicate this is an async response to chrome.runtime.onMessage
    return true;
  }

  switch (request.type) {

  case "syncState": {
    if (chrome.storage.managed) {
      managed.getStore(["removePopupToggle"]).then(managedStore => {
        if (!managedStore || !managedStore.removePopupToggle) {
          syncState(request.state);
        }
        sendResponse();
      });

      // indicate this is an async response to chrome.runtime.onMessage
      return true;
    }

    syncState(request.state);
    sendResponse();
    break;
  }

  }
}

async function onPermissionsChange() {
  let prev_value = ext.showPermissionsPrompt,
    show_permissions_prompt = await shouldShowPermissionsPrompt();

  ext.showPermissionsPrompt = show_permissions_prompt;

  if (ext.showPermissionsPrompt) {
    chrome.action.setBadgeBackgroundColor({ color: "#cc0000" });
    chrome.action.setBadgeText({ text: "!" });
  } else {
    chrome.action.setBadgeText({ text: "" });
  }

  if (ext.initialized && (prev_value != ext.showPermissionsPrompt)) {
    // close the popup if open so it doesn't show the incorrect nudge state
    chrome.extension.getViews({ type: 'popup' }).forEach(win => win.close());
  }
}

/**
 * Keep Just the Links on while an administrator has disabled the popup toggle.
 *
 * Without this, a user who had turned Just the Links off before the policy
 * arrived would stay locked in the off state.
 *
 * @param {?Object} managedStore
 */
async function enforceManagedPolicy(managedStore) {
  if (!managedStore || !managedStore.removePopupToggle) {
    return;
  }

  let userPrefs = { enabled: true };
  await storage.saveStore({ userPrefs });
  await syncRulesets(userPrefs);
}

async function init() {
  let version = chrome.runtime.getManifest().version,
    prev_version = null;

  let store = await storage.getStore(["extVersion", "userPrefs"]);
  if (store) {
    if (store.extVersion) {
      prev_version = store.extVersion;
    }

    // new install
    if (!prev_version) {
      ext.isFirstRun = true;
      await storage.saveStore({
        extVersion: version
      });

    // upgrade
    } else if (version != prev_version) {
      ext.isUpdate = true;
      await storage.saveStore({
        extVersion: version
      });
    }

  } else {
    // failed to read from storage, don't open the welcome page
    console.error("Failed to read from extension storage, try reinstalling to fix");
  }

  let managedStore = null;
  if (chrome.storage.managed) {
    // on first run, getStore polls to work around a Chromium bug
    managedStore = await managed.getStore(["removePopupToggle", "showIntroPage"], ext.isFirstRun);
  }

  if (ext.isFirstRun) {
    console.log("New installation");

    let welcome_page_override = false;
    if (managedStore && Object.hasOwn(managedStore, "showIntroPage")) {
      welcome_page_override = !managedStore.showIntroPage;
    }
    if (!welcome_page_override) {
      openWelcomePageMaybe();
    }

  } else if (ext.isUpdate) {
    console.log("New version");

    if (store && store.userPrefs) {
      await syncRulesets(store.userPrefs);
    }
  }

  await enforceManagedPolicy(managedStore);

  let os = await getPlatformOs();
  // Add warning to toolbar icon on macOS Safari when the extension lacks permissions for Google AND Bing
  if ((platform.platform == "safari") && (os != "ios")) {
    chrome.permissions.onAdded.addListener(onPermissionsChange);
    chrome.permissions.onRemoved.addListener(onPermissionsChange);
    await onPermissionsChange();
  }

  // Firefox treats host permissions as optional, and users can revoke them
  if (platform.platform == "firefox") {
    await onPermissionsChange();
  }

  ext.initialized = true;
}

init();

chrome.runtime.onMessage.addListener(onMessage);

// Apply the policy when an administrator sets it after installation
chrome.storage.onChanged.addListener(function (changes, areaName) {
  if (areaName == "managed" && changes.removePopupToggle && changes.removePopupToggle.newValue) {
    enforceManagedPolicy({ removePopupToggle: true });
  }
});

// Register at the top level so that these events can wake the background page
if (platform.platform == "firefox") {
  chrome.permissions.onAdded.addListener(onPermissionsChange);
  chrome.permissions.onRemoved.addListener(onPermissionsChange);
}
