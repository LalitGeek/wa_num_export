# WhatsApp Contact Extractor

A lightweight and efficient Chrome extension designed to extract your contacts from WhatsApp Web and export them directly to a CSV file.

## Features

- **Automated Extraction:** Automatically scrolls through your contact list to ensure all contacts are captured.
- **Stable DOM Extraction:** Uses advanced DOM traversal to accurately identify contact names and phone numbers even with WhatsApp Web's lazy-loading.
- **Selective Export:** Choose specific contacts to export or use the "Select All" feature.
- **Keyboard Shortcuts:** Supports `Ctrl+A` (or `Cmd+A` on Mac) to quickly select all loaded contacts.
- **CSV Export:** Downloads your selected contacts into a clean, formatted CSV file (`Name`, `Phone Number`).
- **Privacy Focused:** Runs entirely in your browser; no data is sent to external servers.

## Installation

1.  **Download/Clone** this repository to your local machine.
2.  Open your Google Chrome browser and navigate to `chrome://extensions/`.
3.  Enable **Developer mode** by toggling the switch in the top-right corner.
4.  Click the **Load unpacked** button.
5.  Select the folder containing this extension's files (`manifest.json`, `popup.html`, etc.).

## Usage

1.  Navigate to [web.whatsapp.com](https://web.whatsapp.com/) and ensure you are logged in.
2.  Click on the **WhatsApp Contact Extractor** icon in your browser's extension toolbar.
3.  Click the **Load Contacts (Sync New Chat)** button.
    - *The extension will automatically open the "New Chat" pane and scroll through your contacts to sync them.*
4.  Once the sync is complete, a list of contacts will appear in the popup.
5.  Select the contacts you wish to export using the checkboxes.
    - *Tip: Use `Ctrl+A` to select all.*
6.  Click **Export Selected to CSV** to download your file.

## Technical Details

- **Manifest Version:** 3
- **Permissions:** `activeTab`, `scripting`
- **Host Permissions:** `*://web.whatsapp.com/*`

## Disclaimer

This tool is for personal use and data backup purposes. Please respect the privacy of your contacts and adhere to WhatsApp's Terms of Service. The developers are not responsible for any misuse of this tool.

---
*Created for efficient contact management.*
