import { CancellationToken, Disposable, GenericRequestHandler } from 'vscode-languageclient';

/**
 * Handles a request of the MicroProfile language server, for instance by forwarding it to jdt.ls.
 */
export type DelegateRequest = (request: string, params: unknown, token: CancellationToken) => Thenable<unknown>;

/**
 * Something requests can be registered on, such as the language client.
 */
export interface RequestRegistry {
  onRequest(method: string, handler: GenericRequestHandler<unknown, unknown>): Disposable;
}

/**
 * Registers `delegate` as the handler of the `request` sent by the MicroProfile language server.
 *
 * The handler is registered by method name instead of with a one-parameter `RequestType`,
 * because some requests have no params (for instance `microprofile/java/workspaceLabels`),
 * and vscode-jsonrpc rejects those when the request type declares a parameter
 * ("Request ... defines 1 params but received none.").
 *
 * @param registry where to register the request handler
 * @param request the name of the request
 * @param delegate the function that handles the request
 * @returns the disposable that unregisters the handler
 */
export function bindDelegateRequest(registry: RequestRegistry, request: string, delegate: DelegateRequest): Disposable {
  return registry.onRequest(request, (...args: unknown[]) => {
    // vscode-jsonrpc passes the params, if the request has any, followed by the cancellation token
    const token = args[args.length - 1] as CancellationToken;
    const params = args.length > 1 ? args[0] : undefined;
    return delegate(request, params, token);
  });
}
