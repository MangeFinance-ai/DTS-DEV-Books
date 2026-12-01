# Manual smoke test for mfin-v2 (about 10 minutes)

For the owner, in a browser against the app you normally use. Written for the code on `mfin-v2` as of Sprint 7.5 (section 8 only applies once the held-invoice migrations are applied).

**Read this first.**
- Every step marked **CREATES A REAL RECORD AND USES A DOCUMENT NUMBER** saves to the database you are signed in to, and the number it takes is not given back, even if you void the record. This checklist has only one such step, and it is optional (step 7). Everything else says **do not save**.
- If a step says "do not save", leave the page by the sidebar or the Back arrow. If the browser asks about unsaved changes, choose to leave.
- Tick a line only if you saw it. If something differs, write down what you saw and the address in the browser bar.

## Before you start (1 minute)
- [ ] Sign in and open **MFIN**. Note the sidebar entries and their order (write them down or take a screenshot). You will compare at the end.
- [ ] Optional, only if you want to print: make sure the legal entity's default bank account is not a test account (docs/mfin-v2/diagnose-bank.sql).

## 1. Invoice date and period (do not save) , 1 minute
- [ ] Money In, then Customer Invoice, then **Create invoice**. Choose a legal entity. Leave the invoice date as today (November 2026).
- [ ] **Accounting period** shows the November period (read-only, it follows the date). It does not show March or any other month.
- [ ] Change the date to a date in an earlier month that has an open period: the period follows it. Change it to a month with no open period: a plain message says no open period covers it.
- [ ] Put the date back to today. Leave this page without saving.

## 2. Apple to JadeSNOW fills the defaults (do not save) , 2 minutes
- [ ] On **Create invoice**, choose customer **Apple**. The project **JadeSNOW** is offered (if it is the only project, it is selected).
- [ ] **Currency** shows USD, the **rate (Price)** shows 45, and the **payment term** is filled from the project.
- [ ] Type **100** in Hours / Quantity. The line total and **Amount due** show **$4,500.00**. The preview on the right shows the same.
- [ ] If your Apple or JadeSNOW row differs from this, note what the page showed and what the row holds.
- [ ] Set a **Service period** (From and To dates, for example 15 Oct to 14 Nov; leave one empty and Save refuses): the line description fills with it. Leave the page **without saving**.

## 3. Customer 360 (do not save) , 2 minutes
- [ ] Money In, then Customers. Click **View** on Apple. A full page opens (not a side panel). The address ends with the customer's id.
- [ ] The tabs are exactly: Overview, Billing Defaults, Projects, Invoices, Payments.
- [ ] Open **Invoices** and **Payments**: rows show, with "Showing N of M". If M is larger than N, **Load more** adds rows.
- [ ] Press the browser's refresh: the same page and the same tab come back. Press Back: you return to the customer list.
- [ ] Click **Create invoice** in the page header: the invoice builder opens with **Apple already selected**. Leave without saving.

## 4. Details, print and PDF (do not save, uses an invoice that already exists) , 3 minutes
- [ ] Open any existing invoice from the invoice list. The details page shows its lines, totals and status.
- [ ] If it is an **unposted (draft)** invoice and you may edit: **Edit due date and payment terms** is there, with the line "Lines, hours and rates cannot be changed here." Open it and close it with **Cancel**. On a **posted** invoice this button must not exist.
- [ ] Click **Open print page**. The invoice sheet shows. Open **Print options** (a panel, not a dialog): change the consultant names or the service period and press **Apply**: the sheet changes. Press **Reset**: it goes back. These choices are not saved.
- [ ] **Download PDF**. Open the file: the same rows and totals as the screen, the header band is coloured, and a draft says DRAFT.
- [ ] Switch the app to the **dark theme** and repeat Download PDF and the on-screen print page: the table header and rows are readable (dark text on a white sheet).
- [ ] Use the browser's print preview once on a multi-page invoice if you have one: the header row repeats on each page. (Safari and Firefox have not been tested by us.)

## 5. Quick expense and one-time supplier (do not save) , 1 minute
- [ ] Money Out, then Expenses. **Quick expense** is there (if you lack the right to create bills it is shown greyed out with the reason).
- [ ] Open it. You see: Legal entity, Date, Currency (read-only), Vendor, Search accounts and Expense account (only expense accounts), Amount, Supplier invoice number, Description, Project. **Already paid** and **Employee paid** are greyed out with an explanation.
- [ ] Leave the supplier invoice number empty: the text says **"No supplier invoice number: this bill will be filed as EXP-... (an internal reference, not a supplier number)"**.
- [ ] Click **One-time supplier…**: a small form asks for the payee name (required), address and tax ID. **Cancel it. Do not press Use this payee**: that would create a vendor record. Close Quick expense with **Cancel**.
- [ ] Money Out, then Vendor Invoice, **Add vendor bill**: **One-time supplier…** is beside the Vendor list. Close the form with **Cancel**.

## 6. Sidebar unchanged , 30 seconds
- [ ] Compare the sidebar with what you wrote down before step 1: the same entries in the same order. Nothing new under Money In or Money Out.

## 7. OPTIONAL: save one test bill (CREATES A REAL RECORD AND USES A DOCUMENT NUMBER)
Only if you want to see the whole path work.
- [ ] Money Out, Expenses, Quick expense: fill every required field with a small amount (for example 1.00) and a description starting **ZZ-TEST**, choose **Create bill**.
- [ ] You land on the bill's page. It is a **draft**. If you left the supplier number empty, a note says the EXP- reference is an internal reference.
- **CREATES A REAL RECORD AND USES A DOCUMENT NUMBER**, so clean up (below).

## 8. ONLY AFTER migrations A, C, D and B are applied: held invoices, "editable until the first payment" (CREATES REAL RECORDS AND USES DOCUMENT NUMBERS)
Skip this whole section until the owner has applied `20261109101000`, `120000`, `130000` and then `20261109111000` (docs/mfin-v2/MERGE-CHECKLIST.md, "Held invoices"). Before that, none of it appears and the app behaves as before. **Each step that saves creates a real record and uses a document number**; use a small amount and a description starting **ZZ-TEST**, and clean up as below. Do this outside business hours, on a customer and legal entity you can void against, in a period that is open.
- [ ] Money In, Customer Invoice, **Create invoice**: fill it with ZZ-TEST, one line, and **Save draft**. You land on the invoice page (this CREATES A REAL RECORD AND USES A DOCUMENT NUMBER). It already has a number and says: **Not in the ledger yet. You can edit it until the first payment is recorded. Recording the payment posts it and locks it.**
- [ ] In the Customer Invoice list the invoice reads **Draft - not in ledger** under its number. Customer 360, Invoices tab: the same label.
- [ ] On the invoice page there is **Edit invoice** and **Go to Payments**, with the note "Recording the payment posts this invoice to the ledger and locks it." There is no Post button and no "Print as final copy".
- [ ] **Open print page**: the invoice prints as a normal invoice, with no DRAFT title and no watermark. **Download PDF** likewise.
- [ ] **Edit invoice**: the customer, legal entity, accounting book, currency and invoice number are shown but cannot be changed, with the notice "You can change hours, rate, service month, description, tax and due date. You cannot change the customer or legal entity. To change them, void this invoice and create a new one." Change the hours and the rate, **Save changes**: the total changes and the **number stays the same**. The due date box is read-only: it follows the invoice date and the payment term (the server calculates it), so change the payment term or the invoice date and watch it change. There is no Print or Download button on this screen; above the preview a note says to save and open the print page.
- [ ] Try to issue a **credit note** against the invoice: it is refused with "This invoice is not in the ledger yet. Edit it or void it instead."
- [ ] **Go to Payments** and record a payment against the invoice (this puts the amount in the ledger; void the invoice afterwards): the payment is accepted, the invoice page now says **This invoice is in the ledger, so it cannot be edited. Issue a credit note, or void it.**, and **Edit invoice** is gone.
- [ ] Optional, only if a period you can close and reopen exists: save a held invoice dated in that period while it is OPEN, then close the period (it will refuse while the invoice is unposted: use a soft close if you have one, or reopen after). Recording a payment against the invoice then fails with the server's own sentence ("Accounting period ... is closed. Post into an open period, or reopen it first.") and the invoice is still held and editable. **Voiding it fails the same way** (void posts first). Edit its date into an open period, or reopen the period. Also try to SAVE a new invoice dated in the closed period: the save is refused with "The accounting period ... is closed. Choose a date in an open period."
- [ ] If the page says "Could not check what this database supports", Save is off on purpose: use **Check again**.
- [ ] Recurring invoices and invoices from the quick modal are unchanged: they are posted when saved, as before.
- Cleanup: **Void** each ZZ-TEST invoice from its page. Void is disabled with the existing rule's words while payments or credit notes are applied ("Invoice ... has payments applied. Remove them first (or issue a credit note instead)."). A held invoice that is voided is posted and reversed by the existing void path (net zero) and keeps its number.

## Cleanup note for any test records
- A saved draft bill or invoice cannot be deleted from the app. **Void** it from its page (**Void bill** / **Void invoice**, with a reason such as "smoke test"). The number it took stays used; a voided record is visible in the list as VOID.
- A **one-time supplier** you created stays in the normal vendor list. Mark it **inactive** in Money Out, Vendors (Edit, Status). Do not delete a vendor that has a bill.
- Prefix every test record with **ZZ-TEST** so it can be found and reported later.
- If you created nothing, there is nothing to clean up.
