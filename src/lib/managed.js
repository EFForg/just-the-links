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
import { isObject } from "./utils.js";

function getManagedStorage(keys, callback) {
  chrome.storage.managed.get(keys, function (res) {
    if (chrome.runtime.lastError) {
      // ignore "Managed storage manifest not found" errors in Firefox
    }
    callback(res);
  });
}

function pollForManagedStorage(keys, num_tries, callback) {
  const POLL_INTERVAL = 300,
    MAX_TRIES = 15; // ~4.5 second delay to see welcome page for most users

  getManagedStorage(keys, function (managedStore) {
    if (isObject(managedStore) && Object.keys(managedStore).length) {
      // success
      callback(managedStore);
      return;
    }

    num_tries++;
    if (num_tries <= MAX_TRIES) {
      // retry after a wait
      setTimeout(function () {
        pollForManagedStorage(keys, num_tries, callback);
      }, POLL_INTERVAL);
    } else {
      // give up
      callback(null);
    }
  });
}

function getStore(keys, is_first_run = false) {
  return new Promise(resolve => {
    getManagedStorage(keys, function (managedStore) {
      if (isObject(managedStore)) {
        // there are values in managed storage
        if (Object.keys(managedStore).length) {
          resolve(managedStore);
          return;
        }

        // managed storage is an empty object and we just got installed
        if (is_first_run && platform.platform != "firefox") {
          // poll for managed storage to work around Chromium bug
          pollForManagedStorage(keys, 0, function (store) {
            resolve(store);
          });
          return;
        }
      }

      // managed storage is not an object,
      // or it is an empty object but this isn't the first run
      resolve(null);
    });
  });
}

export default {
  getStore
};
