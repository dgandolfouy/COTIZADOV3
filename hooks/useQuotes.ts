
import { useState, useCallback, useEffect } from 'react';
import { Quote, QuoteStatus } from '../types';
import { USERS } from '../constants';
import { generateNotification } from '../services/geminiService';
import { getQuotes, saveQuote } from '../services/supabaseService';

const useQuotes = () => {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const unsubscribe = getQuotes((data) => {
          setQuotes(data);
          setLoading(false);
      });
      return () => unsubscribe();
  }, []);

  const addQuote = useCallback(async (quoteData: Omit<Quote, 'id' | 'fechaSolicitud' | 'estado' | 'notification' >) => {
    // Calcular siguiente ID basado en el máximo existente numérico
    let maxId = 1000;
    quotes.forEach(q => {
        const parts = q.id.split('-');
        if(parts.length > 1) {
             const num = parseInt(parts[1]);
             if(!isNaN(num) && num > maxId) maxId = num;
        }
    });
    
    const nextIdNum = maxId + 1;
    const newId = `C-${String(nextIdNum).padStart(6, '0')}`;

    const newQuote: Quote = {
      id: newId,
      fechaSolicitud: new Date().toISOString(),
      estado: QuoteStatus.Pendiente,
      ...quoteData,
    };

    await saveQuote(newQuote);
    await generateNotification(newQuote, undefined, USERS);
  }, [quotes]);

  const updateQuote = useCallback(async (updatedQuote: Quote) => {
    const originalQuote = quotes.find(q => q.id === updatedQuote.id);
    await saveQuote(updatedQuote);

    if (originalQuote && originalQuote.estado !== updatedQuote.estado) {
        await generateNotification(updatedQuote, originalQuote, USERS);
    }
  }, [quotes]);

  return { quotes, addQuote, updateQuote, loading };
};

export default useQuotes;
