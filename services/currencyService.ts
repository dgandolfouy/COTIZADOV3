
/**
 * Servicio para obtener la cotización del dólar del BROU (Banco República Oriental del Uruguay)
 */

export interface BrouExchangeRate {
    compra: number;
    venta: number;
    fecha: string;
}

export const fetchBrouExchangeRate = async (): Promise<BrouExchangeRate | null> => {
    try {
        // Intentamos usar una API pública que provee los datos del BROU
        // Nota: Esta es una API de terceros que hace scraping del BROU, ya que el BROU no tiene API pública directa.
        const response = await fetch('https://cotizaciones-brou.com.uy/api/cotizaciones', {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            }
        });

        if (!response.ok) {
            throw new Error(`Error al obtener cotización: ${response.status}`);
        }

        const data = await response.json();
        
        // La estructura suele ser un array de monedas, buscamos el Dólar (USD)
        // Ejemplo: [{ "moneda": "Dólar", "compra": 41.5, "venta": 43.9, ... }]
        const usd = data.find((m: { moneda: string; codigo?: string; compra: string | number; venta: string | number }) => m.moneda === 'Dólar' || m.codigo === 'USD');
        
        if (usd) {
            return {
                compra: parseFloat(usd.compra),
                venta: parseFloat(usd.venta),
                fecha: new Date().toISOString()
            };
        }
        
        return null;
    } catch (error) {
        console.error('Error fetching BROU exchange rate:', error);
        return null;
    }
};
