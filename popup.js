let allFetchedContacts = [];

document.getElementById('fetchBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url.includes("web.whatsapp.com")) {
        document.getElementById('status').innerText = "Please open WhatsApp Web first!";
        return;
    }

    const statusEl = document.getElementById('status');
    statusEl.innerText = "Syncing & Auto-scrolling... please stay on the WA tab.";
    document.getElementById('selectionArea').style.display = 'none';
    
    try {
        const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            world: "MAIN",
            func: stableDomExtraction
        });

        allFetchedContacts = results[0].result;

        if (!allFetchedContacts || allFetchedContacts.length === 0) {
            statusEl.innerText = "No contacts found. Make sure your address book is loaded.";
            return;
        }

        renderContactList(allFetchedContacts);
        statusEl.innerText = `Successfully loaded ${allFetchedContacts.length} contacts.`;
        document.getElementById('selectionArea').style.display = 'block';
    } catch (err) {
        console.error(err);
        statusEl.innerText = "Error during extraction. Try again.";
    }
});

function renderContactList(contacts) {
    const container = document.getElementById('contactList');
    container.innerHTML = '';
    contacts.forEach((c, index) => {
        const div = document.createElement('div');
        div.className = 'contact-item';
        div.innerHTML = `
            <input type="checkbox" class="contact-checkbox" data-index="${index}">
            <div class="contact-info">
                <span class="contact-name">${c.name}</span>
                <span class="contact-num">${c.number}</span>
            </div>
        `;
        container.appendChild(div);
    });
}

// Select All Logic
document.getElementById('selectAll').addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    document.querySelectorAll('.contact-checkbox').forEach(cb => cb.checked = isChecked);
});

// Keyboard Shortcut: Ctrl+A
window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        const selectAllCb = document.getElementById('selectAll');
        const newState = !selectAllCb.checked;
        selectAllCb.checked = newState;
        document.querySelectorAll('.contact-checkbox').forEach(cb => cb.checked = newState);
    }
});

// Export Logic
document.getElementById('exportBtn').addEventListener('click', () => {
    const selectedIndexes = Array.from(document.querySelectorAll('.contact-checkbox:checked'))
                                 .map(cb => parseInt(cb.dataset.index));
    
    if (selectedIndexes.length === 0) {
        alert("Please select at least one contact.");
        return;
    }

    const selectedContacts = selectedIndexes.map(idx => allFetchedContacts[idx]);
    const csvRows = [["Name", "Phone Number"]];
    selectedContacts.forEach(c => csvRows.push([`"${c.name.replace(/"/g, '""')}"`, `"${c.number}"`]));
    const csvContent = csvRows.map(e => e.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "whatsapp_contacts_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

// This function runs in the MAIN world - Highly stable DOM version
async function stableDomExtraction() {
    return new Promise(async (resolve) => {
        console.log("WA Extractor: Starting Stable DOM Extraction...");
        
        try {
            // 1. Open New Chat sidebar
            const newChatBtn = document.querySelector('[data-testid="new-chat-outline"]') || document.querySelector('[data-icon="new-chat-outline"]');
            if (newChatBtn) {
                newChatBtn.closest('div[role="button"]')?.click();
                await new Promise(r => setTimeout(r, 2000));
            }

            // 2. Identify the scrollable container in the sidebar
            // WhatsApp's sidebar container usually has a specific class or is a sibling of the header
            const sideBar = document.querySelector('.x1n2onr6.x1ypdohk.x78zum5.x1q0g3np.x1mzt3pk.x1y1aw28') || 
                           document.querySelector('div[role="region"]') ||
                           document.body; // Fallback
            
            // We need to find the actual scrollable element inside the sidebar
            const scrollContainer = Array.from(document.querySelectorAll('div')).find(el => {
                return el.offsetHeight > 0 && el.scrollHeight > el.offsetHeight && el.querySelector('[role="listitem"]');
            }) || sideBar;

            const contactsMap = new Map();
            let lastScrollTop = -1;
            let sameCount = 0;

            console.log("WA Extractor: Starting Scroll & Scrape...");

            while (sameCount < 3) {
                // Scrape all visible items
                const items = document.querySelectorAll('div[role="listitem"]');
                items.forEach(item => {
                    // Method 1: Get all spans with a title
                    const titleSpans = Array.from(item.querySelectorAll('span[title]'));
                    
                    let name = "Unknown";
                    let number = "";

                    titleSpans.forEach(span => {
                        const val = (span.getAttribute('title') || "").trim();
                        // Check if value is a phone number (7-15 digits, optional +)
                        if (/^\+?[\d\s-]{7,15}$/.test(val)) {
                            number = val.replace(/[^\d+]/g, '');
                        } else if (val.length > 0 && name === "Unknown") {
                            name = val;
                        }
                    });

                    // Method 2 Fallback: data-id check
                    if (!number) {
                        const dataId = item.getAttribute('data-id') || "";
                        if (dataId.includes('@c.us') && !dataId.includes('-')) {
                            number = dataId.split('@')[0];
                        }
                    }

                    // If we found a number, add it
                    if (number && number.length >= 7) {
                        // If the name is the same as the number, it's likely an unsaved contact
                        if (!contactsMap.has(number)) {
                            contactsMap.set(number, name);
                        }
                    }
                });

                // Scroll down
                scrollContainer.scrollTop += 600;
                
                if (scrollContainer.scrollTop === lastScrollTop) {
                    sameCount++;
                } else {
                    sameCount = 0;
                }
                lastScrollTop = scrollContainer.scrollTop;
                
                // Wait for lazy load
                await new Promise(r => setTimeout(r, 600));
                console.log(`WA Extractor: Found ${contactsMap.size} unique contacts...`);
            }

            // Cleanup
            document.querySelector('[data-testid="back"]')?.click();

            const result = Array.from(contactsMap.entries()).map(([num, name]) => ({
                name: name,
                number: num
            })).sort((a, b) => a.name.localeCompare(b.name));

            console.log(`WA Extractor: Finished. Total ${result.length} contacts.`);
            resolve(result);

        } catch (e) {
            console.error("WA Extractor: DOM Error:", e);
            resolve([]);
        }
    });
}
