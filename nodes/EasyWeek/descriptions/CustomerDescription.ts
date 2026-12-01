import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['customer'], operation } });

const optionalCustomerFields: INodeProperties[] = [
	{
		displayName: 'Birthday',
		name: 'birthday',
		type: 'string',
		placeholder: '1990-05-01',
		default: '',
		description: 'Date of birth as YYYY-MM-DD',
	},
	{
		displayName: 'Comment',
		name: 'comment',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
		description: 'Note about the client for your team',
	},
	{
		displayName: 'Company Name',
		name: 'company_name',
		type: 'string',
		default: '',
		description: 'Name of the business. Required when Is Business is on.',
	},
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		default: '',
	},
	{
		displayName: 'Is Business',
		name: 'is_business',
		type: 'boolean',
		default: false,
		description: 'Whether the client is a business',
	},
	{
		displayName: 'Last Name',
		name: 'last_name',
		type: 'string',
		default: '',
	},
	{
		displayName: 'Telegram',
		name: 'telegram',
		type: 'string',
		default: '',
	},
	{
		displayName: 'VAT Number',
		name: 'vat_number',
		type: 'string',
		default: '',
	},
	{
		displayName: 'WhatsApp',
		name: 'whatsapp',
		type: 'string',
		default: '',
	},
];

export const customerOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['customer'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Add a client to your workspace',
				action: 'Create a client',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a client',
				action: 'Get a client',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many clients, or find one by phone or email',
				action: 'Get many clients',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Change the details of a client',
				action: 'Update a client',
			},
		],
		default: 'create',
	},
];

export const customerFields: INodeProperties[] = [
	// create
	{
		displayName: 'Phone',
		name: 'phone',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+491621234567',
		displayOptions: show(['create']),
		description: 'Phone number in international format. Each client of a workspace has their own.',
	},
	{
		displayName: 'First Name',
		name: 'firstName',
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
		options: optionalCustomerFields,
	},

	// get, update
	{
		displayName: 'Client ID',
		name: 'customerUuid',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(['get', 'update']),
		description: 'UUID of the client',
	},

	// update
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show(['update']),
		options: [
			{
				displayName: 'First Name',
				name: 'first_name',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Phone',
				name: 'phone',
				type: 'string',
				placeholder: '+491621234567',
				default: '',
			},
			...optionalCustomerFields,
		],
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
		displayOptions: { show: { resource: ['customer'], operation: ['getAll'], returnAll: [false] } },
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
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				description: 'Only the client with exactly this email',
			},
			{
				displayName: 'Phone',
				name: 'phone',
				type: 'string',
				default: '',
				description: 'Only the client with this phone number',
			},
		],
	},
];
