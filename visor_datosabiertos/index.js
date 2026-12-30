/// Proyecto: Crear visualizador de datos abiertos en navegador:
import Chart from 'https://cdn.jsdelivr.net/npm/chart.js@4/auto/+esm'; //importar desde la fuente la libreria para hacer charts

import { get_data } from './helpers.js';



// Crear div para grafica


// 0) queries:

//      === Consultas === 


const query_dep = "SELECT distinct case(dpto = 'BOGOTÁ, D.C.', 'BOGOTÁ', true, dpto) as dpto_norm" //TODO: leer de carpeta'queries'

//      ===  datasets === 


const dataset_list={

   
     Precipitación:'s54a-sgyg',//Precipitaciones:  link: https://dev.socrata.com/foundry/www.datos.gov.co/s54a-sgyg

     Departamento: '82di-kkh9'/// Codigo Departamentos y Municipios : https://dev.socrata.com/foundry/www.datos.gov.co/82di-kkh9

}

// 1 )  Bloque: obtener data



// === Funcion para consumir datos de la api de socrata ===

// async function loadData(QUERY="select * limit 1", dataset_name="Precipitación"){

// const id_dataset=dataset_list[dataset_name]   //busca el nombre del id

// const res = await fetch(`https://www.datos.gov.co/api/v3/views/${id_dataset}/query.json`, {
//   method: 'POST',
//   headers: {
//     'Content-Type': 'application/json',
//     'X-App-Token': ''
//   },
//   body: JSON.stringify({
//     query: QUERY
//   })
// })


// const data= await res.json()


// return data
// }



//  === selectores ===

//const DEP = await loadData(query_dep,"Departamento")// cargo data de código departeamentos
const DEP= await get_data('82di-kkh9')

/// Construir map que sirve para construir un los elementos del selector (input), se deja bogotá activo por defecto
const deps = DEP.map(function (departamento) {  
  console.log(Object.values(departamento))
  const name_dep = Object.values(departamento)[0];
  if (name_dep === 'BOGOTÁ') {
    return `<label><input type="checkbox" name="depto" value="${name_dep}" checked> ${name_dep}</label>`;
  }
  return `<label><input type="checkbox" name="depto" value="${name_dep}"> ${name_dep}</label>`;
}).join('');


const div= document.createElement("div") //crear div
div.id='deptos' //añadir identificador para darle estilo

div.innerHTML=`<H1>Seleccione los Departamentos</H1><H2>${deps}</H2>` // se insertan los departamentos (por defecto esta activo bogotá)
document.body.append(div) // se añade al body


const div_date= document.createElement("div")
div_date.innerHTML=`<label>Fecha Inicial: <input type="date" value="2026-12-07" id="fecha_min"></label> <label>Fecha Final: <input type="date" value="2026-12-22" id="fecha_max"></label>`
div_date.className = 'filtro-fechas'
document.body.append(div_date)

const dt_min=document.querySelector('#fecha_min')
const dt_max=document.querySelector('#fecha_max')
dt_min.addEventListener('change', ()=>{
  
  dt_max.min=dt_min.value
  dt_max.value=dt_min.value
  

})


let grafica; // se inicialia la variable grafico para que se pueda borrar//recrear


const contenido = document.createElement("div")
contenido.id = "contenido"




const contenedor_tabla=document.createElement("div")
contenedor_tabla.id="resumen"

// document.body.append(contenedor_tabla)

const div_chart= document.createElement("div")
div_chart.innerHTML="<canvas id='myChart'></canvas>"

// document.body.append(div_chart)
contenido.append(contenedor_tabla, div_chart)
document.body.append(contenido)



async function getDataPrecipitacion (){
  
  const data_resumen=[] // se crea un array vacio
  const inputs_checked=[...document.querySelectorAll('input[name="depto"]:checked')] 
  const deps = inputs_checked.map( i => i.value) // 1) Buscamos todos inputs con nombre depto que esten seleccionadados -> luego sus valores los convertimos arrays (Se traen los nombres de los departamentos seleccionados)
  const deps_seleccionados = deps.map( i => `"${i}"`) 

  // console.log(deps_seleccionados)  
  const query = `SELECT * WHERE fechaobservacion between '${dt_min.value}T00:00:00' and '${dt_max.value}T23:59:59' and upper(departamento) in (${deps_seleccionados})` //se construye la query con los deptos seleccioandos ()
  
  
  //const data= await loadData(query,"Precipitación")
  const data= await get_data('s54a-sgyg_2026_12')

  
  for (const dep of deps) {
   
    const data_dep=data.filter(d =>((d.departamento ?? d.Departamento)?.toUpperCase())=== dep)
    
    const resumen={ 'nombre_departamento':dep,  'valor':Math.round(data_dep.reduce((total,valorMunicipio)=> total+Number((valorMunicipio.valorobservado?? valorMunicipio.ValorObservado ?? 0)),0))}
    console.log(resumen) //TODO :hacer como objeto(claramento esto es por practicar conceptos posiblemente la mejor manera es hacer la logica dentro de SQL o alguna libreria)
    data_resumen.push(resumen) // La api se demora en responder por la cantidad de datos... y la tabla se grafica lento. Lo mejor es hacer un gropby dede socrata y llenar la tabla con los totales, pero como la idea es hacer un map-reduce y afianzar conceptos no sé hizo asi. En una versión 2 se implementara  o en otra tabla
    // console.log(data_dep)
    console.log(`${dep} Total de precipitacion es:${resumen}`)
    }

  
  
  
  // console.log(data_resumen)
  // console.log(Object.values(data_resumen)[0])

  const rows=data_resumen.map(row => `
    
      <tr>
      <th scope ="row">${row.nombre_departamento}</th>
      <td>${row.valor}</td>
      `
    ).join("")
    

  



  
  contenedor_tabla.innerHTML=`
    <h2>Tabla Resumen Por Departamento</h2>
  <table>
    <caption>DEPARTAMENTOS</caption>
    <thead>
      <tr>
        <th scope="col">Nombre Departamento</th>
        <th scope="col">Total de Precipitación</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  
  ` 
 //  == Bloque Grafica ==
 
 
 const ctx = document.getElementById('myChart');
 const deps_labels = deps.map( i => `${i}`) 

 grafica?.destroy(); // se destruye la grafica el ?. sirve para evitar el error cuando no esta crada
 
 grafica =  new Chart(ctx, {
     type: 'bar',
     data: {
       labels: deps_labels,
       datasets: [{
         label: '# Precipitación',
         data: data_resumen.map(row => row.valor),
         borderWidth: 1
       }]
     },
     options: {
      maintainAspectRatio: false,// para que respete las reglas de css
       scales: {
         y: {
           beginAtZero: true
         }
       }
     }
   });
 


  
  
  


  return {data}} //carga la data 

const data = await getDataPrecipitacion()

// Se crea un eventListener para que implemenete los cambios en los departamentos seleccionados
addEventListener('change', async () => {
    const   {data}= await getDataPrecipitacion()

        


})
















