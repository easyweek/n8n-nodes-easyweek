import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError, requestPath } from 'n8n-workflow';

import { bookingFields, bookingOperations } from './descriptions/BookingDescription';
import {
	locationFields,
	locationOperations,
	serviceFields,
	serviceOperations,
	staffMemberFields,
	staffMemberOperations,
	timeSlotFields,
	timeSlotOperations,
} from './descriptions/CatalogDescription';
import { customerFields, customerOperations } from './descriptions/CustomerDescription';
import {
	easyWeekApiRequest,
	easyWeekApiRequestAllItems,
	getLocationTimezone,
	loadLocations,
	loadServices,
	loadStaffers,
	toApiInstant,
} from './GenericFunctions';

/** Keeps only the fields the user filled in. */
function filledFields(fields: IDataObject): IDataObject {
	const result: IDataObject = {};
	for (const [key, value] of Object.entries(fields)) {
		if (value !== '' && value !== undefined && value !== null) {
			result[key] = value;
		}
	}
	return result;
}

export class EasyWeek implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'EasyWeek',
		name: 'easyWeek',
		icon: { light: 'file:easyweek.svg', dark: 'file:easyweek.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Create and manage bookings and clients in EasyWeek online appointment booking',
		defaults: {
			name: 'EasyWeek',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'easyWeekApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Booking', value: 'booking' },
					{ name: 'Client', value: 'customer' },
					{ name: 'Free Time Slot', value: 'timeSlot' },
					{ name: 'Location', value: 'location' },
					{ name: 'Service', value: 'service' },
					{ name: 'Staff Member', value: 'staffMember' },
				],
				default: 'booking',
			},
			...bookingOperations,
			...bookingFields,
			...customerOperations,
			...customerFields,
			...locationOperations,
			...locationFields,
			...serviceOperations,
			...serviceFields,
			...staffMemberOperations,
			...staffMemberFields,
			...timeSlotOperations,
			...timeSlotFields,
		],
	};

	methods = {
		loadOptions: {
			getLocations: loadLocations,
			getServices: loadServices,
			getStaffers: loadStaffers,
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const responseData = await runOperation.call(this, resource, operation, i);

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(responseData),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				// Both constructors hand back an error that is already of their type.
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, { itemIndex: i });
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}

function limitOf(this: IExecuteFunctions, i: number): number | undefined {
	const returnAll = this.getNodeParameter('returnAll', i) as boolean;
	return returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
}

function instantParameter(
	this: IExecuteFunctions,
	value: unknown,
	timezone: string,
	i: number,
): string {
	try {
		return toApiInstant(String(value), timezone);
	} catch (error) {
		throw new NodeOperationError(this.getNode(), (error as Error).message, { itemIndex: i });
	}
}

async function runOperation(
	this: IExecuteFunctions,
	resource: string,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	if (resource === 'booking') {
		return await runBooking.call(this, operation, i);
	}
	if (resource === 'customer') {
		return await runCustomer.call(this, operation, i);
	}
	if (resource === 'location' && operation === 'getAll') {
		return await easyWeekApiRequestAllItems.call(
			this,
			requestPath`/locations`,
			{},
			limitOf.call(this, i),
		);
	}
	if (resource === 'service' && operation === 'getAll') {
		const locationUuid = this.getNodeParameter('locationUuid', i) as string;
		return await easyWeekApiRequestAllItems.call(
			this,
			requestPath`/locations/${locationUuid}/services`,
			{},
			limitOf.call(this, i),
		);
	}
	if (resource === 'staffMember' && operation === 'getAll') {
		const locationUuid = this.getNodeParameter('locationUuid', i) as string;
		return await easyWeekApiRequestAllItems.call(
			this,
			requestPath`/locations/${locationUuid}/staffers`,
			{},
			limitOf.call(this, i),
		);
	}
	if (resource === 'timeSlot' && operation === 'getAll') {
		return await getFreeTimeSlots.call(this, i);
	}
	throw new NodeOperationError(
		this.getNode(),
		`The operation "${operation}" of "${resource}" is not supported`,
		{ itemIndex: i },
	);
}

async function runBooking(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'create') {
		const locationUuid = this.getNodeParameter('locationUuid', i) as string;
		const timezone = await getLocationTimezone.call(this, locationUuid);
		const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
		const body: IDataObject = {
			location_uuid: locationUuid,
			service_uuid: this.getNodeParameter('serviceUuid', i) as string,
			reserved_on: instantParameter.call(this, this.getNodeParameter('startTime', i), timezone, i),
			customer_phone: this.getNodeParameter('customerPhone', i) as string,
			customer_first_name: this.getNodeParameter('customerFirstName', i) as string,
			...filledFields(additionalFields),
		};
		return await easyWeekApiRequest.call(this, 'POST', requestPath`/bookings`, body);
	}

	if (operation === 'getAll') {
		const filters = filledFields(this.getNodeParameter('filters', i) as IDataObject);
		const timezone = this.getTimezone();
		for (const key of ['created_at_from', 'created_at_to', 'reserved_on_from', 'reserved_on_to']) {
			if (filters[key] !== undefined) {
				filters[key] = instantParameter.call(this, filters[key], timezone, i);
			}
		}
		return await easyWeekApiRequestAllItems.call(
			this,
			requestPath`/bookings`,
			filters,
			limitOf.call(this, i),
		);
	}

	const bookingUuid = this.getNodeParameter('bookingUuid', i) as string;

	if (operation === 'get') {
		return await easyWeekApiRequest.call(this, 'GET', requestPath`/bookings/${bookingUuid}`);
	}

	if (operation === 'cancel') {
		const body: IDataObject = {
			cancel_reason: this.getNodeParameter('cancelReason', i) as string,
			...filledFields({ internal_notes: this.getNodeParameter('internalNotes', i) as string }),
		};
		return await easyWeekApiRequest.call(
			this,
			'PUT',
			requestPath`/bookings/${bookingUuid}/status/cancel`,
			body,
		);
	}

	if (operation === 'reschedule') {
		const booking = await easyWeekApiRequest.call(
			this,
			'GET',
			requestPath`/bookings/${bookingUuid}`,
		);
		if (typeof booking.timezone !== 'string' || booking.timezone === '') {
			throw new NodeApiError(this.getNode(), booking as JsonObject, {
				message: `Booking ${bookingUuid} has no timezone`,
				itemIndex: i,
			});
		}
		const body: IDataObject = {
			reserved_on: instantParameter.call(
				this,
				this.getNodeParameter('startTime', i),
				booking.timezone,
				i,
			),
			is_send_notification_on_reschedule: this.getNodeParameter('notifyClient', i) as boolean,
		};
		return await easyWeekApiRequest.call(
			this,
			'PUT',
			requestPath`/bookings/${bookingUuid}/reschedule`,
			body,
		);
	}

	throw new NodeOperationError(
		this.getNode(),
		`The booking operation "${operation}" is not supported`,
		{
			itemIndex: i,
		},
	);
}

async function runCustomer(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'create') {
		const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
		const body: IDataObject = {
			phone: this.getNodeParameter('phone', i) as string,
			first_name: this.getNodeParameter('firstName', i) as string,
			...filledFields(additionalFields),
		};
		return await easyWeekApiRequest.call(this, 'POST', requestPath`/customers`, body);
	}

	if (operation === 'getAll') {
		const filters = filledFields(this.getNodeParameter('filters', i) as IDataObject);
		return await easyWeekApiRequestAllItems.call(
			this,
			requestPath`/customers`,
			filters,
			limitOf.call(this, i),
		);
	}

	const customerUuid = this.getNodeParameter('customerUuid', i) as string;

	if (operation === 'get') {
		return await easyWeekApiRequest.call(this, 'GET', requestPath`/customers/${customerUuid}`);
	}

	if (operation === 'update') {
		const updateFields = filledFields(this.getNodeParameter('updateFields', i) as IDataObject);
		if (Object.keys(updateFields).length === 0) {
			throw new NodeOperationError(this.getNode(), 'Add at least one field to update', {
				itemIndex: i,
			});
		}
		return await easyWeekApiRequest.call(
			this,
			'PUT',
			requestPath`/customers/${customerUuid}`,
			updateFields,
		);
	}

	throw new NodeOperationError(
		this.getNode(),
		`The client operation "${operation}" is not supported`,
		{
			itemIndex: i,
		},
	);
}

async function getFreeTimeSlots(this: IExecuteFunctions, i: number): Promise<IDataObject[]> {
	const locationUuid = this.getNodeParameter('locationUuid', i) as string;
	const qs: IDataObject = {
		service_uuid: this.getNodeParameter('serviceUuid', i) as string,
		range_start: this.getNodeParameter('rangeStart', i) as string,
		range_end: this.getNodeParameter('rangeEnd', i) as string,
		...filledFields({ staffer_uuid: this.getNodeParameter('stafferUuid', i) as string }),
	};
	const response = await easyWeekApiRequest.call(
		this,
		'GET',
		requestPath`/locations/${locationUuid}/time-slots`,
		undefined,
		qs,
	);
	if (!Array.isArray(response.dates)) {
		throw new NodeApiError(this.getNode(), response as JsonObject, {
			message: 'EasyWeek returned free times without dates',
			itemIndex: i,
		});
	}

	const slots: IDataObject[] = [];
	for (const day of response.dates as IDataObject[]) {
		if (!Array.isArray(day.slots)) {
			throw new NodeApiError(this.getNode(), response as JsonObject, {
				message: `EasyWeek returned the day ${String(day.date)} without slots`,
				itemIndex: i,
			});
		}
		for (const slot of day.slots as IDataObject[]) {
			slots.push({
				date: day.date,
				start: slot.start,
				end: slot.end,
				timezone: response.timezone,
				quantity: slot.quantity,
				price: slot.price,
				price_formatted: slot.price_formatted,
				currency: response.currency,
			});
		}
	}
	return slots;
}
