import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class EasyWeekApi implements ICredentialType {
	name = 'easyWeekApi';

	displayName = 'EasyWeek API';

	icon: Icon = { light: 'file:../icons/easyweek.svg', dark: 'file:../icons/easyweek.dark.svg' };

	documentationUrl =
		'https://github.com/easyweek/n8n-nodes-easyweek?tab=readme-ov-file#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				'Secret of a key from Settings › Developers › API keys in your EasyWeek account. It is shown only once, when you create the key.',
		},
		{
			displayName: 'Workspace',
			name: 'workspace',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'your-company',
			description: 'Workspace name shown next to the key on the page where you create it',
		},
		{
			displayName: 'Host',
			name: 'host',
			type: 'string',
			required: true,
			default: 'https://my.easyweek.io',
			description: 'Address of EasyWeek. Change it only for a test environment.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
				Workspace: '={{$credentials.workspace}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.host.replace(/\\/+$/, "")}}/api/public/v2',
			url: '/workspace',
			method: 'GET',
		},
	};
}
