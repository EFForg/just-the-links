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
import { cloneObj, getHostPermissions, getPlatformOs } from "./lib/utils.js";

let DEFAULT_STATE = {
  enabled: true
};

let summary_on = chrome.i18n.getMessage('popup_status_enabled'),
  summary_off = chrome.i18n.getMessage('popup_status_disabled'),
  summary_google_only = chrome.i18n.getMessage('popup_status_google_enabled'),
  summary_bing_only = chrome.i18n.getMessage('popup_status_bing_enabled');

document.addEventListener("DOMContentLoaded", async function () {
  let toggle = /** @type {HTMLInputElement} */ (document.getElementById("enabled")),
    enabledSummary = /** @type {HTMLSpanElement} */ (document.getElementById("enabled-summary"));

  // Popup starts with the default state but the actual state (if it exists)
  // is layered on as soon as we get it from extension storage
  let currentState = cloneObj(DEFAULT_STATE);

  async function renderState() {
    toggle.checked = currentState.enabled;
    enabledSummary.textContent = (currentState.enabled ? summary_on : summary_off);

    // Safari users might grant permissions on one site only
    if (platform.platform == "safari" && currentState.enabled) {
      let hostPatterns = await getHostPermissions();

      let bing = hostPatterns.includes("*://www.bing.com/*") ||
        hostPatterns.includes("*://*.bing.com/*");
      let google = hostPatterns.includes("*://www.google.com/*") ||
        hostPatterns.includes("*://*.google.com/*");

      if (google && !bing) {
        enabledSummary.textContent = summary_google_only;
      } else if (bing && !google) {
        enabledSummary.textContent = summary_bing_only;
      }
    }
  }

  function syncState() {
    chrome.runtime.sendMessage({
      type: "syncState",
      state: currentState
    });
  }

  async function init() {
    // Load state from extension storage and render to replace defaults
    let store = await storage.getStore(["userPrefs"]);
    if (store) {
      if (store.userPrefs) {
        currentState = cloneObj(store.userPrefs);
      }
    } else {
      // failed to read from storage, disable toggle
      toggle.disabled = true;
    }
    renderState();

    if (chrome.storage.managed) {
      let managedStore = await managed.getStore(["removePopupToggle"]);
      if (managedStore && managedStore.removePopupToggle) {
        // TODO styling
        toggle.disabled = true;
      }
    }

    toggle.addEventListener("change", function () {
      currentState.enabled = this.checked;
      renderState();
      syncState();
    });
    toggle.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        this.click();
      }
    });

    let is_safari = (platform.platform == "safari");
    let os = await getPlatformOs();

    if (is_safari) {
      let hostPatterns = await getHostPermissions();
      if (hostPatterns.length) {
        // don't show the permissions nudge on the popup
        // and clear the "!" badge text
        chrome.action.setBadgeText({ text: "" });

      } else {
        document.body.classList.add("permissions-prompt");

        if (os != "ios") {
          chrome.action.setBadgeBackgroundColor({ color: "#cc0000" });
          chrome.action.setBadgeText({ text: "!" });

          let button = /** @type {HTMLButtonElement} */ (document.getElementById("permissions-button"));
          button.addEventListener("click", function () {
            chrome.runtime.sendNativeMessage(
              "org.EFF.just-links.Extension",
              "openExtensionSettingsPage");
          });
        }
      }
    }

    if (is_safari && os == "ios") {
      document.body.classList.add("ios-safari");
    }

    if (os == "android") {
      document.body.classList.add("android");
    }

    // all done
    document.documentElement.style.overflow = 'visible';
    document.documentElement.style.visibility = 'visible';
    // don't turn on the toggle transition until after rendering the non-default, user preference state
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('preload');
    });
  }

  init();
});
