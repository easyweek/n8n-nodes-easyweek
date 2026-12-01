import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['booking'], operation } });

export const bookingOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['booking'] } },
		options: [
			{
				name: 'Cancel',
				value: 'cancel',
				description: 'Cancel a booking',
				action: 'Cancel a booking',
			},
			{
				name: 'Create',
				value: 'create',
				description: 'Book a service for a client',
				action: 'Create a booking',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a booking',
				action: 'Get a booking',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many bookings',
				action: 'Get many bookings',
			},
			{
				name: 'Reschedule',
				value: 'reschedule',
				description: 'Move a booking to another time',
				action: 'Reschedule a booking',
			},
		],
		default: 'create',
	},
];

export const bookingFields: INodeProperties[] = [
	// create
	{
		displayName: 'Location Name or ID',
		name: 'locationUuid',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getLocations' },
		required: true,
		default: '',
		displayOptions: show(['create']),
		description:
			'Location of the business where the service takes place. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
	{
		displayName: 'Service Name or ID',
		name: 'serviceUuid',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getServices', loadOptionsDependsOn: ['locationUuid'] },
		required: true,
		default: '',
		displayOptions: show(['create']),
		description:
			'Service to book. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
	{
		displayName: 'Start Time',
		name: 'startTime',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: show(['create']),
		description:
			'When the booking starts. A time without an offset is the local time of the location, for example 2026-12-24T10:00:00.',
	},
	{
		displayName: 'Client Phone',
		name: 'customerPhone',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+491621234567',
		displayOptions: show(['create']),
		description: 'Phone number of the client in international format',
	},
	{
		displayName: 'Client First Name',
		name: 'customerFirstName',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(['create']),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show(['create']),
		options: [
			{
				displayName: 'Client Email',
				name: 'customer_email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
			},
			{
				displayName: 'Client Last Name',
				name: 'customer_last_name',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Comment',
				name: 'booking_comment',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Note of the client for the booking',
			},
			{
				displayName: 'Source',
				name: 'source',
				type: 'string',
				default: '',
				description:
					'Name of a booking source of your workspace, for example instagram. A name that is not in your list is saved as unknown.',
			},
			{
				displayName: 'Staff Member Name or ID',
				name: 'staffer_uuid',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getStaffers', loadOptionsDependsOn: ['locationUuid'] },
				default: '',
				description:
					'Staff member for the booking. Without one EasyWeek picks a free staff member. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
		],
	},

	// get, cancel, reschedule
	{
		displayName: 'Booking ID',
		name: 'bookingUuid',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(['get', 'cancel', 'reschedule']),
		description: 'UUID of the booking',
	},

	// cancel
	{
		displayName: 'Reason',
		name: 'cancelReason',
		type: 'options',
		default: 'canceled',
		displayOptions: show(['cancel']),
		options: [
			{ name: 'Canceled', value: 'canceled' },
			{ name: 'Did Not Come', value: 'didnt_come' },
			{ name: 'Other', value: 'other' },
			{ name: 'Postponed', value: 'postponed' },
			{ name: 'Spam', value: 'spam' },
			{ name: 'Wrong Order', value: 'wrong_order' },
		],
	},
	{
		displayName: 'Internal Notes',
		name: 'internalNotes',
		type: 'string',
		default: '',
		displayOptions: show(['cancel']),
		description: 'Note for your team, the client does not see it',
	},

	// reschedule
	{
		displayName: 'New Start Time',
		name: 'startTime',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: show(['reschedule']),
		description:
			'New start of the booking. A time without an offset is the local time of the location of the booking.',
	},
	{
		displayName: 'Notify Client',
		name: 'notifyClient',
		type: 'boolean',
		default: true,
		displayOptions: show(['reschedule']),
		description: 'Whether to tell the client about the new time',
	},

	// getAll
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: show(['getAll']),
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: { show: { resource: ['booking'], operation: ['getAll'], returnAll: [false] } },
		description: 'Max number of results to return',
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show(['getAll']),
		options: [
			{
				displayName: 'Client ID',
				name: 'customer_uuid',
				type: 'string',
				default: '',
				description: 'Only bookings of this client (UUID)',
			},
			{
				displayName: 'Created After',
				name: 'created_at_from',
				type: 'dateTime',
				default: '',
				description: 'Only bookings created at or after this time',
			},
			{
				displayName: 'Created Before',
				name: 'created_at_to',
				type: 'dateTime',
				default: '',
				description: 'Only bookings created at or before this time',
			},
			{
				displayName: 'Location ID',
				name: 'location_uuid',
				type: 'string',
				default: '',
				description: 'Only bookings at this location (UUID)',
			},
			{
				displayName: 'Staff Member ID',
				name: 'staffer_uuid',
				type: 'string',
				default: '',
				description: 'Only bookings of this staff member (UUID)',
			},
			{
				displayName: 'Starts After',
				name: 'reserved_on_from',
				type: 'dateTime',
				default: '',
				description: 'Only bookings that start at or after this time',
			},
			{
				displayName: 'Starts Before',
				name: 'reserved_on_to',
				type: 'dateTime',
				default: '',
				description: 'Only bookings that start at or before this time',
			},
			{
				displayName: 'State',
				name: 'state',
				type: 'options',
				default: 'upcoming',
				options: [
					{
						name: 'Upcoming',
						value: 'upcoming',
						description: 'In the future and not closed',
					},
					{
						name: 'In Progress',
						value: 'in_progress',
						description: 'Going on now and not closed',
					},
					{
						name: 'Archive',
						value: 'archive',
						description: 'In the past or closed',
					},
				],
			},
		],
	},
];
