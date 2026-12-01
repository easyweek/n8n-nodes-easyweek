# n8n-nodes-easyweek

[EasyWeek](https://easyweek.io/business) nodes for [n8n](https://n8n.io). EasyWeek is online appointment booking and client management software for service businesses such as salons, clinics and studios, with more than 50,000 users. Online booking is included in every plan, including the free one.

With these nodes your n8n workflows start on every new booking, create and manage bookings and clients, and read your locations, services, staff and free time.

- **EasyWeek Trigger:** starts a workflow when a new booking appears in your workspace
- **EasyWeek:** works with bookings, clients, locations, services, staff members and free time slots; also usable as a tool of the n8n AI Agent

## Installation

In n8n open **Settings › Community Nodes**, click **Install**, enter `n8n-nodes-easyweek` and confirm. See the [n8n guide to community nodes](https://docs.n8n.io/integrations/community-nodes/installation/) for details.

## Credentials

1. In your EasyWeek account open [Settings › Developers › API keys](https://my.easyweek.io/settings/developers/api) and create a key. Copy the secret right away: it is shown only once.
2. The same page shows the name of your workspace next to the key.
3. In n8n create an **EasyWeek API** credential: paste the secret into **API Key** and the workspace name into **Workspace**. Keep **Host** as `https://my.easyweek.io`.

n8n checks the credential right away by reading your workspace.

## EasyWeek Trigger

| Trigger | Starts the workflow when |
| --- | --- |
| New Booking | A new booking appears in your workspace |

**Locations** limits the trigger to bookings at chosen locations; empty means all of them. The trigger polls EasyWeek on the schedule you set in the node (every minute by default) and sends each booking once. After you activate a workflow it reports bookings made from that moment on. A manual test run shows the newest booking of the last 30 days as a sample.

Each booking carries its ID, location, start and end in UTC and in local time, duration, status, and the client with name, phone and email.

## EasyWeek node

| Resource | Operations |
| --- | --- |
| Booking | Create, Get, Get Many, Reschedule, Cancel |
| Client | Create, Get, Get Many (find by phone or email), Update |
| Free Time Slot | Get Many: the free times to book a service, one item per time |
| Location | Get Many |
| Service | Get Many (of a location) |
| Staff Member | Get Many (of a location) |

### Times and time zones

A start time without an offset, such as `2026-12-24T10:00:00`, is read as local time of the location: a booking for 10:00 in a Berlin salon starts at 10:00 in Berlin, whatever the time zone of your n8n. A time with an offset (`2026-12-24T10:00:00+01:00`) or in UTC (`2026-12-24T09:00:00Z`) is taken as is. Free time slots come in local time of the location, so `{{ $json.date }}T{{ $json.start }}:00` from a free slot books exactly that slot.

The date filters of **Booking › Get Many** use the time zone of your workflow for values without an offset.

## Example workflows

- **New bookings to a spreadsheet or CRM:** EasyWeek Trigger › Google Sheets or your CRM node.
- **Booking from a form or a chat:** Free Time Slot › Get Many to offer times, then Booking › Create with the chosen slot.
- **AI receptionist:** add EasyWeek as a tool of the AI Agent node, so the agent can look up free times, book and reschedule.
- **Clients from other systems:** Client › Get Many with the phone to check if the client exists, then Client › Create or Update.

## Compatibility

Tested with n8n 2.49.9. The nodes have no dependencies besides n8n itself.

## Resources

- [EasyWeek API reference](https://developers.easyweek.io/docs/api-reference/intro)
- [EasyWeek help center](https://support.easyweek.io)
- [EasyWeek on Zapier](https://zapier.com/apps/easyweek/integrations) and [on Make](https://www.make.com/en/integrations/easyweek)
- [EasyWeek MCP server](https://github.com/easyweek/easyweek-mcp) for Claude, ChatGPT and other AI assistants
- [Booking widget for any website](https://github.com/easyweek/widget-example-integration)

## License

[MIT](LICENSE.md)
