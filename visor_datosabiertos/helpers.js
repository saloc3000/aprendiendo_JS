import * as duckdb from 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm/+esm';



async function iniciarDuckDB() {
  const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());

  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' })
  );
  const worker = new Worker(workerUrl);

  const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(), worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

  return db.connect();
} // Codig generado con claude para inicializar 

const conn= await iniciarDuckDB()

export async function get_data(dataset) {
    //Se leen los datos de la ruta y se retornan
    const url = new URL(`../extract_data/${dataset}.parquet`, import.meta.url).href;

    const result= await conn.query(`select *, from read_parquet('${url}')`);// leer los datos del dataset seleccionado
    const data= result.toArray().map(fila=>fila.toJSON()) //convierte la query en un array y convierte cada elemento del array en un json para poder ser leido
    return data
    
}


