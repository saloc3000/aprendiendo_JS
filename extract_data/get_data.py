# consumimos el historico por ejemplo hasta noviembre ->Luego actualizamos cada mes completo en cada corrida (cada 7 dias)


# == Bloque Librerias ==
import requests as re
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
import calendar
import duckdb



#== Parametros ==

BASE = Path(__file__).parent
dataset_dict={ #diccionario para los dataset

   
     'Precipitación':'s54a-sgyg',

     'Departamento': '82di-kkh9'

}

def get_data(URL:str='https://www.datos.gov.co/api/v3/views', method:str="export", query:str="select * ",init_date=None, end_date=None,dataset="Precipitación"):
    ''''

    Esta función obtiene los datos de socrata.
    args:
    URL: URL a consultar
    method: metodo de exportación(retorna csv, ideal para exportación masiva) o json
    query: consulta SOQL. Se puede usar en json o export.
    dataset: nombre del dataset a consultar.
    init_date: fecha de consulta inicial (YYYY-MM-DD)
    end_date:fecha de consulta final (YYYY-MM-DD)


    '''
    
    if dataset not in dataset_dict.keys(): #TODO: Cualquier id es válido, pero solo quiero restingir la función a los dataset de interes.
        return "No es un dataset válido"
 
    if method not in ["export","json"]:
        return "no es un método válido"
 
    if (isinstance(end_date, str)) and (init_date is None):
        
        return "Debe elegir una fecha inicial"
    
    if (isinstance(init_date, str)) and (end_date is None):
        end_date=init_date
        print("no se definio fecha final, se consulta solo un día")
    if (end_date is not None)  or (init_date is not None):
        query=query+f' WHERE fechaobservacion between "{init_date}T00:00:00" and "{end_date}T23:59:59"'
        print(query)
    
    
    HEADERS= {
    'Content-Type': 'application/json',
    'X-App-Token': 'BHf4MfRsbHQPIesvanSRCDqJN'
  }
   
    id_dataset=dataset_dict[dataset]
    if method == "export":
        URL=f'{URL}/{id_dataset}/export.csv'
        print(URL)
        # response=re.post(url=URL, headers=HEADERS, json={'query':query})
        # print(response.status_code)
        ruta = BASE / f"{id_dataset}.csv"
        # with open(ruta, "wb") as f:
        #     f.write(response.content)
        with re.post(url=URL, headers=HEADERS, json={"query": query}, stream=True) as response:
            print(response.status_code)
            with open(ruta, "wb") as f: #usar oopción de stream debido a que estas consultas son más largas
                for chunk in response.iter_content(chunk_size=1024 * 1024):
                    f.write(chunk)
        print(f"Guardado en {ruta}")
        

    else:
        URL=f'{URL}/{id_dataset}/query.json'
        print(URL)
        response=re.post(url=URL, headers=HEADERS, json={'query':query})
        print(response.status_code)
        print(response.json())


    


   
    

   


    return id_dataset

def main ():
    
    month=datetime.now(ZoneInfo("America/Bogota")).month
    year=datetime.now(ZoneInfo("America/Bogota")).year
    days=calendar.monthrange(year, month)[1]
    init_date=f"{year}-{month:02d}-01" #02d para que quede con dos digitos el mes siempre
    #init_date="2026-12-22"
    end_date=init_date
    # end_date=f"{year}-{month}-{days}"
    
    print(init_date)
    print(end_date)


    #id=get_data(method="export",query=f' select * WHERE fechaobservacion between "{init_date}T00:00:00" and "{end_date}T23:59:59"')
    id=get_data(method="export",query=f' select *', init_date=init_date, end_date=end_date)
    file = (BASE / f"{id}.csv").as_posix() ## para que no ocurran problemas con la ruta.
    output = (BASE / f"{id}_{year}_{month}.parquet").as_posix()
    duckdb.sql(f"select * from '{BASE}\{id}.csv' limit 5").show()
    duckdb.sql(f"COPY (select * from '{file}') TO '{output}' (FORMAT parquet)")

main()


