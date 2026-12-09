import SafariServices
import os.log

let extensionBundleIdentifier = "org.EFF.just-links.Extension"

class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {

    func beginRequest(with context: NSExtensionContext) {
        let request = context.inputItems.first as? NSExtensionItem

        let profile: UUID?
        if #available(iOS 17.0, macOS 14.0, *) {
            profile = request?.userInfo?[SFExtensionProfileKey] as? UUID
        } else {
            profile = request?.userInfo?["profile"] as? UUID
        }

        let message: Any?
        if #available(iOS 15.0, macOS 11.0, *) {
            message = request?.userInfo?[SFExtensionMessageKey]
        } else {
            message = request?.userInfo?["message"]
        }

        os_log(.default, "Received message from browser.runtime.sendNativeMessage: %@ (profile: %@)", String(describing: message), profile?.uuidString ?? "none")

        // Handle "openExtensionSettingsPage" message by opening Safari Extensions Settings page
#if os(macOS)
        if message as? String == "openExtensionSettingsPage" {
            SFSafariApplication.showPreferencesForExtension(
                withIdentifier: extensionBundleIdentifier,
                completionHandler: { error in
                    if error != nil {
                        os_log(.error, "Error opening Just the Links' Safari Extensions Settings page: %{public}@", error!.localizedDescription)
                    }
                }
            )
            context.completeRequest(returningItems: nil, completionHandler: nil)
            return
        }
#endif

        let response = NSExtensionItem()
        if #available(iOS 15.0, macOS 11.0, *) {
            response.userInfo = [ SFExtensionMessageKey: [ "echo": message ] ]
        } else {
            response.userInfo = [ "message": [ "echo": message ] ]
        }

        context.completeRequest(returningItems: [ response ], completionHandler: nil)
    }

}
