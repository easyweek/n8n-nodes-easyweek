import type {
	IDataObject,
	INode,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError, requestPath } from 'n8n-workflow';

import { easyWeekApiRequestAllItems, formatApiInstant, loadLocations } from './GenericFunctions';

/** Each poll looks this far back again, so a booking stored late or a clock skew is not missed. */
const OVERLAP_MS = 10 * 60 * 1000;

/** How far back a manual test run looks for a sample booking. */
const SAMPLE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

interface PollState {
	lastPollMs?: number;
	seenUuids?: string[];
}

function createdAtMs(node: INode, booking: IDataObject): number {
	const ms = typeof booking.created_at === 'string' ? Date.parse(booking.created_at) : NaN;
	if (Number.isNaN(ms)) {
		throw new NodeOperationError(node, `Booking ${String(booking.uuid)} has no valid created_at`);
	}
	return ms;
}

export class EasyWeekTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'EasyWeek Trigger',
		name: 'easyWeekTrigger',
		icon: { light: 'file:easyweek.svg', dark: 'file:easyweek.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description: 'Starts the workflow when a new booking is made in EasyWeek',
		defaults: {
			name: 'EasyWeek Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'easyWeekApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Trigger On',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'New Booking',
						value: 'newBooking',
						description: 'Triggers when a client or your team makes a booking',
					},
				],
				default: 'newBooking',
			},
			{
				displayName: 'Location Names or IDs',
				name: 'locationUuids',
				type: 'multiOptions',
				typeOptions: { loadOptionsMethod: 'getLocations' },
				default: [],
				description:
					'Only bookings at these locations; empty means all locations. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
		],
	};

	methods = {
		loadOptions: {
			getLocations: loadLocations,
		},
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const locationUuids = this.getNodeParameter('locationUuids') as string[];
		const state = this.getWorkflowStaticData('node') as PollState;
		const nowMs = Date.now();
		const node = this.getNode();
		const created = (booking: IDataObject) => createdAtMs(node, booking);

		const readSince = async (sinceMs: number): Promise<IDataObject[]> => {
			const bookings = await easyWeekApiRequestAllItems.call(this, requestPath`/bookings`, {
				created_at_from: formatApiInstant(sinceMs),
			});
			return locationUuids.length === 0
				? bookings
				: bookings.filter((booking) => locationUuids.includes(String(booking.location_uuid)));
		};

		try {
			if (this.getMode() === 'manual') {
				const recent = await readSince(nowMs - SAMPLE_WINDOW_MS);
				if (recent.length === 0) {
					return null;
				}
				const newest = recent.reduce((a, b) => (created(b) > created(a) ? b : a));
				return [this.helpers.returnJsonArray([newest])];
			}

			if (state.lastPollMs === undefined || state.seenUuids === undefined) {
				// First run after activation: report only bookings made from now on.
				state.lastPollMs = nowMs;
				state.seenUuids = [];
				return null;
			}

			const seen = new Set(state.seenUuids);
			const bookings = await readSince(state.lastPollMs - OVERLAP_MS);
			const fresh = bookings
				.filter((booking) => !seen.has(String(booking.uuid)))
				.sort((a, b) => created(a) - created(b));

			const nextFromMs = nowMs - OVERLAP_MS;
			state.seenUuids = bookings
				.filter((booking) => created(booking) >= nextFromMs)
				.map((booking) => String(booking.uuid));
			state.lastPollMs = nowMs;

			return fresh.length === 0 ? null : [this.helpers.returnJsonArray(fresh)];
		} catch (error) {
			// Both constructors hand back an error that is already of their type.
			if (error instanceof NodeApiError) {
				throw new NodeApiError(node, error as unknown as JsonObject);
			}
			throw new NodeOperationError(node, error as Error);
		}
	}
}
