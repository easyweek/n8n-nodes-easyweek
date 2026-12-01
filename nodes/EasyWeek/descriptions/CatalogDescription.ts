import type { INodeProperties } from 'n8n-workflow';

const locationPicker = (resource: string): INodeProperties => ({
	displayName: 'Location Name or ID',
	name: 'locationUuid',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getLocations' },
	required: true,
	default: '',
	displayOptions: { show: { resource: [resource], operation: ['getAll'] } },
	description:
		'Location of the business. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
});

const limitFields = (resource: string): INodeProperties[] => [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: { show: { resource: [resource], operation: ['getAll'] } },
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: { show: { resource: [resource], operation: ['getAll'], returnAll: [false] } },
		description: 'Max number of results to return',
	},
];

export const locationOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['location'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the locations of your business',
				action: 'Get many locations',
			},
		],
		default: 'getAll',
	},
];

export const locationFields: INodeProperties[] = [...limitFields('location')];

export const serviceOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['service'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the services of a location',
				action: 'Get many services',
			},
		],
		default: 'getAll',
	},
];

export const serviceFields: INodeProperties[] = [
	locationPicker('service'),
	...limitFields('service'),
];

export const staffMemberOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['staffMember'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the staff members of a location',
				action: 'Get many staff members',
			},
		],
		default: 'getAll',
	},
];

export const staffMemberFields: INodeProperties[] = [
	locationPicker('staffMember'),
	...limitFields('staffMember'),
];

export const timeSlotOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['timeSlot'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the free times to book a service, one item per time',
				action: 'Get many free time slots',
			},
		],
		default: 'getAll',
	},
];

export const timeSlotFields: INodeProperties[] = [
	locationPicker('timeSlot'),
	{
		displayName: 'Service Name or ID',
		name: 'serviceUuid',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getServices', loadOptionsDependsOn: ['locationUuid'] },
		required: true,
		default: '',
		displayOptions: { show: { resource: ['timeSlot'], operation: ['getAll'] } },
		description:
			'Service to book. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
	{
		displayName: 'From Date',
		name: 'rangeStart',
		type: 'string',
		required: true,
		default: '',
		placeholder: '2026-12-24',
		displayOptions: { show: { resource: ['timeSlot'], operation: ['getAll'] } },
		description: 'First day to search, as YYYY-MM-DD in the timezone of the location',
	},
	{
		displayName: 'To Date',
		name: 'rangeEnd',
		type: 'string',
		required: true,
		default: '',
		placeholder: '2026-12-31',
		displayOptions: { show: { resource: ['timeSlot'], operation: ['getAll'] } },
		description: 'Last day to search, as YYYY-MM-DD',
	},
	{
		displayName: 'Staff Member Name or ID',
		name: 'stafferUuid',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getStaffers', loadOptionsDependsOn: ['locationUuid'] },
		default: '',
		displayOptions: { show: { resource: ['timeSlot'], operation: ['getAll'] } },
		description:
			'Only free times of this staff member; empty searches all of them. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
];
