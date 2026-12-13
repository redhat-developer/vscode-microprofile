import * as assert from 'assert/strict';
import { PassThrough } from 'stream';
import { CancellationToken, MessageConnection } from 'vscode-languageclient';
import { createMessageConnection, StreamMessageReader, StreamMessageWriter } from 'vscode-languageclient/node';
import { bindDelegateRequest } from '../../../languageServer/delegateRequest';

interface DelegatedCall {
  request: string;
  params: unknown;
  hasToken: boolean;
}

describe('Delegate requests from the MicroProfile language server', () => {

  let server: MessageConnection;
  let client: MessageConnection;
  let calls: DelegatedCall[];

  beforeEach(() => {
    const toClient = new PassThrough();
    const toServer = new PassThrough();
    // the MicroProfile language server side, which sends the requests
    server = createMessageConnection(new StreamMessageReader(toServer), new StreamMessageWriter(toClient));
    // the vscode-microprofile side, which delegates them
    client = createMessageConnection(new StreamMessageReader(toClient), new StreamMessageWriter(toServer));
    calls = [];
    const delegate = async (request: string, params: unknown, token: CancellationToken) => {
      calls.push({ request, params, hasToken: CancellationToken.is(token) });
      return { delegated: request };
    };
    bindDelegateRequest(client, 'microprofile/java/workspaceLabels', delegate);
    bindDelegateRequest(client, 'microprofile/java/projectLabels', delegate);
    client.listen();
    server.listen();
  });

  afterEach(() => {
    server.dispose();
    client.dispose();
  });

  it('Should delegate a request that has no params', async () => {
    const result = await server.sendRequest('microprofile/java/workspaceLabels');
    assert.deepEqual(result, { delegated: 'microprofile/java/workspaceLabels' });
    assert.deepEqual(calls, [{ request: 'microprofile/java/workspaceLabels', params: undefined, hasToken: true }]);
  });

  it('Should delegate a request with its params', async () => {
    const params = { uri: 'file:///project/src/main/java/Foo.java', types: ['maven'] };
    const result = await server.sendRequest('microprofile/java/projectLabels', params);
    assert.deepEqual(result, { delegated: 'microprofile/java/projectLabels' });
    assert.deepEqual(calls, [{ request: 'microprofile/java/projectLabels', params, hasToken: true }]);
  });
});
