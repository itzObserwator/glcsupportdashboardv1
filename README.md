# GLC support console

## Local dashboards

Run the two commands from this directory in separate terminals.

| Role | Command | Local address |
| --- | --- | --- |
| Support executive | `npm run dev` | [Executive dashboard](http://localhost:3000) |
| Support lead | `npm run dev:admin` | [Support admin](http://localhost:3100) |

The admin overview combines open tickets with conversations that have no ticket. Select a workload card, owner or support area to filter the case queue. Assigning a linked case updates both the ticket and the conversation. The admin preview uses sample owners and the local ticket queue. Browser-only preview changes are separate on each port.

Use **Team & access** to set the first support lead password and add named executives. Setting this password protects both dashboards. The admin port accepts the lead account and the executive port accepts the lead or a named executive. Each has a separate sign-in session. Both servers must use the same `GLC_DESK_DIR` for shared cases and credentials. The default is `.glc/`.

## Try the chat-first workflow

1. Run `npm run dev` and open [Account settings](http://localhost:3000/admin) on localhost. Choose the first support lead password. Until setup, the shared inbox is a preview. The lead signs in with the agent name blank. Use **Add support agent** for named operators and select their receiving team.
2. For an end-to-end example, open **Users**, choose an account, expand **Invite customer to chat** and generate a link. Open it in a separate browser profile and send an enquiry. The private link gives access to the account’s non-sample chat history for 24 hours. Generating another link revokes the previous one. A localhost URL works on the same machine.
3. In **Conversations**, select the enquiry, choose the support area, and reply. Choose **Resolve in chat** for a quick answer. For an investigation, choose **Raise ticket**, enter the work completed, delay reason and next update, then select **Send reference to customer**. Use **Case tools** for the account panel on smaller screens.
4. **Sent to chat** confirms the server saved the message. **Received by customer chat** means the customer browser loaded that enquiry and acknowledged the reference. It does not confirm a human read it. Sample chats have no connected recipient.
5. In **Tickets**, review evidence, record private notes and communicate updates. A different operator on the receiving team can accept a handoff. Saving internal changes leaves the public draft and promised update intact. Use the send action to confirm the recipient and replace a commitment. Verified closure requires the area checklist and a matching record for specialized issues. Closing a shared ticket posts the customer resolution and closes the linked chat. Customers can rate the outcome or start a follow-up enquiry.
6. Reopening a ticket requires a new update time and sends a customer notification. Previous ratings stay with the earlier closure. A different agent must approve a change from a specialist area to General before verified closure. For a single-operator setup, add a second agent or restore the correct specialist category.
7. Resolution time averages successful closure cycles. The dashboard uses all successful cycles and Reports limits the calculation to tickets opened within the selected filters. Open over 7 days counts unresolved tickets more than 168 hours into their current open cycle. Reopening restarts the clock. Customer chat drafts are scoped to the invitation and browser tab. Attachments require reattachment after refresh.

## Storage and deployment

The local dashboards use a persistent, writable data directory on one machine. `.glc/` stores account credentials, sessions, conversations, attachments and tickets. Set `GLC_DESK_DIR` to use a separate private directory. Keep it outside public assets and source control. The file store reads and writes a workspace snapshot. It is intended for local evaluation and small volumes.

The existing account directory, financial records and evidence are fixtures. Legacy tickets, drafts, preferences and scheduled exports remain browser-local. Signed-in queues and reports exclude preview conversations and legacy local tickets. Preview analytics use a separate illustrative dataset. Scheduled exports run per operator while the console is open. Customer messages are exchanged through the included web chat. There is no external messaging gateway or financial settlement integration.

Use test data until production identity, verified customer access, data retention and shared database requirements have been addressed.

## Checks

```sh
npm run lint
npx tsc --noEmit
npm run build -- --webpack
node --test tests/chat-first.test.mjs
```

The workflow test runs against the production build on a temporary loopback port and isolates all credentials and customer records in a temporary directory.
