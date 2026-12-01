import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodePropertyOptions,
	IPollFunctions,
	JsonObject,
	RequestPath,
	WithRequestTarget,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError, requestPath, requestUrl } from 'n8n-workflow';

type EasyWeekContext = IExecuteFunctions | ILoadOptionsFunctions | IPollFunctions;

/** Most items the API returns per page. */
export const MAX_PAGE_SIZE = 100;

async function getBaseUrl(this: EasyWeekContext): Promise<string> {
	const credentials = await this.getCredentials('easyWeekApi');
	const host = typeof credentials.host === 'string' ? credentials.host.trim() : '';
	if (host === '') {
		throw new NodeOperationError(this.getNode(), 'The Host of the EasyWeek credential is empty');
	}
	return `${host.replace(/\/+$/, '')}/api/public/v2`;
}

export async function easyWeekApiRequest(
	this: EasyWeekContext,
	method: IHttpRequestMethods,
	resource: RequestPath,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<IDataObject> {
	const baseUrl = await getBaseUrl.call(this);
	const options: WithRequestTarget<IHttpRequestOptions> = {
		method,
		url: requestUrl`${baseUrl}${resource}`,
		headers: { Accept: 'application/json' },
		json: true,
	};
	if (body !== undefined) {
		options.body = body;
	}
	if (qs !== undefined) {
		options.qs = qs;
	}

	try {
		return (await this.helpers.httpRequestWithAuthentication.call(
			this,
			'easyWeekApi',
			options,
		)) as IDataObject;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

/** Reads a paginated list; stops after `limit` items when a limit is given. */
export async function easyWeekApiRequestAllItems(
	this: EasyWeekContext,
	resource: RequestPath,
	qs: IDataObject,
	limit?: number,
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	const perPage = limit === undefined ? MAX_PAGE_SIZE : Math.min(limit, MAX_PAGE_SIZE);
	let page = 1;
	let lastPage = 1;

	do {
		const response = await easyWeekApiRequest.call(this, 'GET', resource, undefined, {
			...qs,
			page,
			per_page: perPage,
		});
		const data = response.data;
		const meta = response.meta as IDataObject | undefined;
		if (!Array.isArray(data) || meta === undefined || typeof meta.last_page !== 'number') {
			throw new NodeApiError(this.getNode(), response as JsonObject, {
				message: 'EasyWeek returned a list without data or pagination',
			});
		}
		items.push(...(data as IDataObject[]));
		if (limit !== undefined && items.length >= limit) {
			return items.slice(0, limit);
		}
		lastPage = meta.last_page;
		page++;
	} while (page <= lastPage);

	return items;
}

/** Offset of a timezone from UTC at the given instant, in milliseconds. */
function timezoneOffsetMs(utcMs: number, timezone: string): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: timezone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	}).formatToParts(new Date(utcMs));
	const part = (type: string) => {
		const found = parts.find((p) => p.type === type);
		if (found === undefined) {
			throw new Error(`Cannot read ${type} of a date in ${timezone}`);
		}
		return Number(found.value);
	};
	const wallClockAsUtc = Date.UTC(
		part('year'),
		part('month') - 1,
		part('day'),
		part('hour'),
		part('minute'),
		part('second'),
	);
	return wallClockAsUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Formats an instant the way the EasyWeek API v2 expects it: UTC, seconds, "Z". */
export function formatApiInstant(utcMs: number): string {
	return new Date(utcMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Turns a date and time from the node into a UTC instant for the API. A value with an offset
 * or "Z" is taken as is; a value without one is local time of the given timezone.
 */
export function toApiInstant(value: string, timezone: string): string {
	const text = value.trim();
	if (/(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(text)) {
		const ms = Date.parse(text);
		if (Number.isNaN(ms)) {
			throw new Error(`"${value}" is not a valid date and time`);
		}
		return formatApiInstant(ms);
	}

	const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/.exec(text);
	if (match === null) {
		throw new Error(`"${value}" is not a date and time like 2026-12-24T10:00:00`);
	}
	// A time written without seconds starts at second 0.
	const seconds = match[6] === undefined ? 0 : Number(match[6]);
	const wallClockAsUtc = Date.UTC(
		Number(match[1]),
		Number(match[2]) - 1,
		Number(match[3]),
		Number(match[4]),
		Number(match[5]),
		seconds,
	);
	let utcMs = wallClockAsUtc - timezoneOffsetMs(wallClockAsUtc, timezone);
	const offsetAtResult = timezoneOffsetMs(utcMs, timezone);
	if (wallClockAsUtc - offsetAtResult !== utcMs) {
		utcMs = wallClockAsUtc - offsetAtResult;
	}
	return formatApiInstant(utcMs);
}

/** IANA timezone of a location, read from EasyWeek. */
export async function getLocationTimezone(
	this: IExecuteFunctions,
	locationUuid: string,
): Promise<string> {
	const location = await easyWeekApiRequest.call(
		this,
		'GET',
		requestPath`/locations/${locationUuid}`,
	);
	const timezone = (location.timezone as IDataObject | undefined)?.name;
	if (typeof timezone !== 'string' || timezone === '') {
		throw new NodeApiError(this.getNode(), location as JsonObject, {
			message: `Location ${locationUuid} has no timezone`,
		});
	}
	return timezone;
}

function fullName(item: IDataObject): string {
	return [item.first_name, item.last_name]
		.filter((part) => typeof part === 'string' && part !== '')
		.join(' ');
}

export async function loadLocations(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const locations = await easyWeekApiRequestAllItems.call(this, requestPath`/locations`, {});
	return locations.map((location) => ({
		name: String(location.name),
		value: String(location.uuid),
	}));
}

function currentLocation(this: ILoadOptionsFunctions): string {
	const locationUuid = this.getCurrentNodeParameter('locationUuid');
	if (typeof locationUuid !== 'string' || locationUuid === '') {
		throw new NodeOperationError(this.getNode(), 'Choose a location first');
	}
	return locationUuid;
}

export async function loadServices(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const locationUuid = currentLocation.call(this);
	const services = await easyWeekApiRequestAllItems.call(
		this,
		requestPath`/locations/${locationUuid}/services`,
		{},
	);
	return services.map((service) => ({
		name: String(service.name),
		value: String(service.uuid),
	}));
}

export async function loadStaffers(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const locationUuid = currentLocation.call(this);
	const staffers = await easyWeekApiRequestAllItems.call(
		this,
		requestPath`/locations/${locationUuid}/staffers`,
		{},
	);
	return staffers.map((staffer) => ({
		name: fullName(staffer),
		value: String(staffer.uuid),
	}));
}
