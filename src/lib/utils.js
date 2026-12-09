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

let RULESET_IDS = ["google", "bing"];
let HOST_PERMISSIONS = ["*://www.bing.com/*", "*://www.google.com/*"];

async function syncRulesets(state) {
  let enableRulesetIds = [];
  let disableRulesetIds = [];
  if (state.enabled) {
    enableRulesetIds = RULESET_IDS;
  } else {
    disableRulesetIds = RULESET_IDS;
  }
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds,
    disableRulesetIds
  });
}

/**
 * Check if extension has all requested host permissions
 *
 * @returns {Promise<Boolean>}
 */
async function hasHostPermissions() {
  let has_google_bing_permissions = await chrome.permissions.contains({ origins: HOST_PERMISSIONS });
  return has_google_bing_permissions;
}

/**
 * Used to check if extension has host permissions for the active tab.
 *
 * Returns the active tab's URL if the extension has permissions.
 *
 * @returns {Promise<(String|false)>} Resolves with URL or `false`
 */
async function getActiveTabUrl() {
  let tabs = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });

  // tab.url requires the 'tabs' permission or a matching host permission
  // NOTE: update Safari logic if 'tabs' permission is ever added to manifest
  if (tabs && tabs[0] && tabs[0].url) {
    return tabs[0].url;
  } else {
    return false;
  }
}

/**
 * @returns {Promise<Boolean>}
 */
async function shouldShowPermissionsPrompt() {
  let has_host_permissions = await hasHostPermissions();
  let has_active_tab_permissions = await getActiveTabUrl();

  return !has_host_permissions && !has_active_tab_permissions;
}

/**
 * @returns {Promise<String>}
 */
async function getPlatformOs() {
  let info = await chrome.runtime.getPlatformInfo();
  return info.os;
}

function cloneObj(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * @returns {Boolean}
 */
function isObject(obj) {
  let type = typeof obj;
  return type === 'function' || type === 'object' && !!obj;
}

/**
 * From Underscore v1.6.0
 *
 * @returns {Function}
 */
function debounce(func, wait, immediate) {
  let timeout, args, context, timestamp, result;

  let later = function () {
    let last = Date.now() - timestamp;
    if (last < wait) {
      timeout = setTimeout(later, wait - last);
    } else {
      timeout = null;
      if (!immediate) {
        result = func.apply(context, args);
        context = args = null;
      }
    }
  };

  return function () {
    context = this; // eslint-disable-line consistent-this
    args = arguments;
    timestamp = Date.now();
    let callNow = immediate && !timeout;
    if (!timeout) {
      timeout = setTimeout(later, wait);
    }
    if (callNow) {
      result = func.apply(context, args);
      context = args = null;
    }

    return result;
  };
}

export {
  cloneObj,
  debounce,
  getActiveTabUrl,
  getPlatformOs,
  hasHostPermissions,
  isObject,
  shouldShowPermissionsPrompt,
  syncRulesets,
};
