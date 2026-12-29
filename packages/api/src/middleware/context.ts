/** Lo que los middleware le dejan a cada pedido. */
export interface AppEnv {
  Variables: {
    /** Va en la respuesta de error y en el log: es lo que una persona puede informar. */
    requestId: string;
  };
}
