import { supabase } from '../src/supabase';
import { Quote, Cliente, DieCut, InventoryItem, JumboPreset, FieldConfig } from '../types';

/**
 * SQL PARA CREAR LAS TABLAS EN EL EDITOR DE SUPABASE:
 * 
 * -- 1. Tabla de Perfiles de Usuario
 * -- Nota: Eliminamos el FK estricto a auth.users para permitir crear perfiles de vendedores 
 * -- que no necesariamente tengan cuenta de acceso, aunque lo ideal es que sí la tengan.
 * CREATE TABLE user_profiles (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   nombre TEXT NOT NULL,
 *   email TEXT,
 *   role TEXT NOT NULL DEFAULT 'Asistente Comercial',
 *   password TEXT,
 *   notification_preferences JSONB DEFAULT '{"emailNewQuote":true,"emailApproved":true,"emailRejected":true,"emailQuoted":true}'::jsonb,
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
 * );
 * 
 * -- 2. Tabla de Clientes
 * CREATE TABLE clientes (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   codigo TEXT UNIQUE NOT NULL,
 *   nombre TEXT NOT NULL,
 *   direccion TEXT,
 *   ciudad TEXT,
 *   telefono TEXT,
 *   ruc TEXT,
 *   email TEXT,
 *   contacto TEXT,
 *   moneda_predeterminada TEXT,
 *   condicion_pago_predeterminada TEXT,
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
 * );
 * 
 * -- 3. Tabla de Troqueles
 * CREATE TABLE die_cuts (
 *   id TEXT PRIMARY KEY, -- Código del troquel (ej: T-105)
 *   ancho FLOAT NOT NULL,
 *   largo FLOAT NOT NULL,
 *   carreras INTEGER NOT NULL,
 *   forma TEXT NOT NULL,
 *   gap FLOAT,
 *   radio FLOAT,
 *   image_url TEXT,
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
 * );
 * 
 * -- 4. Tabla de Inventario
 * CREATE TABLE inventory (
 *   id TEXT PRIMARY KEY, -- Código del material
 *   nombre TEXT NOT NULL,
 *   tipo TEXT NOT NULL,
 *   ancho FLOAT NOT NULL,
 *   stock_metros FLOAT NOT NULL,
 *   min_stock FLOAT DEFAULT 0,
 *   color_hex TEXT,
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
 * );
 * 
 * -- 5. Tabla de Presets de Jumbos
 * CREATE TABLE jumbo_presets (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   material_code TEXT UNIQUE NOT NULL,
 *   default_width FLOAT NOT NULL,
 *   default_length FLOAT NOT NULL,
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
 * );
 * 
 * -- 6. Tabla de Configuración del Sistema (Listas y Campos)
 * CREATE TABLE system_config (
 *   id TEXT PRIMARY KEY DEFAULT 'global_config',
 *   field_config JSONB NOT NULL,
 *   custom_lists JSONB NOT NULL,
 *   updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
 * );
 * 
 * -- 7. Tabla de Cotizaciones (Quotes)
 * CREATE TABLE quotes (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   data JSONB NOT NULL,
 *   fecha_solicitud TIMESTAMP WITH TIME ZONE NOT NULL,
 *   vendedor_id TEXT,
 *   cliente_nombre TEXT,
 *   estado TEXT,
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
 * );
 * 
 * -- Habilitar Realtime para todas
 * ALTER PUBLICATION supabase_realtime ADD TABLE user_profiles, clientes, die_cuts, inventory, jumbo_presets, system_config, quotes;
 */

interface ClienteRow {
  id: string;
  codigo: string;
  nombre: string;
  direccion?: string;
  ciudad?: string;
  telefono?: string;
  ruc?: string;
  email?: string;
  contacto?: string;
  moneda_predeterminada?: 'USD' | 'UYU';
  condicion_pago_predeterminada?: string;
}

// --- Clientes ---
export const getClientes = (callback: (clientes: Cliente[]) => void) => {
  // Carga inicial
  supabase
    .from('clientes')
    .select('*')
    .order('nombre', { ascending: true })
    .then(({ data, error }) => {
      if (error) {
        console.error('Error fetching clientes:', error);
        return;
      }
      callback((data as ClienteRow[] || []).map((c) => ({
        id: c.id,
        codigo: c.codigo,
        nombre: c.nombre,
        direccion: c.direccion,
        ciudad: c.ciudad,
        telefono: c.telefono,
        ruc: c.ruc,
        email: c.email,
        contacto: c.contacto,
        monedaPredeterminada: c.moneda_predeterminada,
        condicionPagoPredeterminada: c.condicion_pago_predeterminada
      } as Cliente)));
    });

  // Suscripción en tiempo real
  const subscription = supabase
    .channel('clientes_changes')
    .on('postgres_changes', { event: '*', table: 'clientes' }, () => {
      // Recargar todo cuando hay cambios (para simplificar)
      supabase
        .from('clientes')
        .select('*')
        .order('nombre', { ascending: true })
        .then(({ data }) => {
          if (data) callback((data as ClienteRow[]).map((c) => ({
            id: c.id,
            codigo: c.codigo,
            nombre: c.nombre,
            direccion: c.direccion,
            ciudad: c.ciudad,
            telefono: c.telefono,
            ruc: c.ruc,
            email: c.email,
            contacto: c.contacto,
            monedaPredeterminada: c.moneda_predeterminada,
            condicionPagoPredeterminada: c.condicion_pago_predeterminada
          } as Cliente)));
        });
    })
    .subscribe();

  return () => {
    supabase.removeChannel(subscription);
  };
};

export const importClientes = async (clientes: Omit<Cliente, 'id'>[]) => {
  try {
    const { error } = await supabase
      .from('clientes')
      .upsert(
        clientes.map(c => ({ 
          codigo: c.codigo, 
          nombre: c.nombre,
          direccion: c.direccion,
          ciudad: c.ciudad,
          telefono: c.telefono,
          ruc: c.ruc,
          email: c.email,
          contacto: c.contacto,
          moneda_predeterminada: c.monedaPredeterminada,
          condicion_pago_predeterminada: c.condicionPagoPredeterminada
        })),
        { onConflict: 'codigo' }
      );
    
    if (error) throw error;
    return clientes.length;
  } catch (error) {
    console.error('Error importing clientes:', error);
    throw error;
  }
};

export const saveCliente = async (cliente: Omit<Cliente, 'id'>) => {
  try {
    const { data, error } = await supabase
      .from('clientes')
      .upsert([
        {
          codigo: cliente.codigo,
          nombre: cliente.nombre,
          direccion: cliente.direccion,
          ciudad: cliente.ciudad,
          telefono: cliente.telefono,
          ruc: cliente.ruc,
          email: cliente.email,
          contacto: cliente.contacto,
          moneda_predeterminada: cliente.monedaPredeterminada,
          condicion_pago_predeterminada: cliente.condicionPagoPredeterminada
        }
      ], { onConflict: 'codigo' })
      .select()
      .single();
    
    if (error) throw error;
    return data as ClienteRow;
  } catch (error) {
    console.error('Error saving cliente:', error);
    throw error;
  }
};

// --- Users ---
export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data;
};

interface DieCutRow {
  id: string;
  ancho: number;
  largo: number;
  carreras: number;
  forma: string;
  gap?: number;
  radio?: number;
  image_url?: string;
}

// --- Die Cuts ---
export const getDieCuts = (callback: (dies: DieCut[]) => void) => {
  supabase.from('die_cuts').select('*').then(({ data }) => {
    if (data) callback((data as DieCutRow[]).map((d) => ({
      id: d.id,
      ancho: d.ancho,
      largo: d.largo,
      carreras: d.carreras,
      forma: d.forma,
      gap: d.gap,
      radio: d.radio,
      imageUrl: d.image_url
    })));
  });

  const sub = supabase.channel('dies_changes').on('postgres_changes', { event: '*', table: 'die_cuts' }, () => {
    supabase.from('die_cuts').select('*').then(({ data }) => { 
      if (data) callback((data as DieCutRow[]).map((d) => ({
        id: d.id,
        ancho: d.ancho,
        largo: d.largo,
        carreras: d.carreras,
        forma: d.forma,
        gap: d.gap,
        radio: d.radio,
        imageUrl: d.image_url
      }))); 
    });
  }).subscribe();
  return () => supabase.removeChannel(sub);
};

export const saveDieCutToSupabase = async (die: DieCut) => {
  const { error } = await supabase.from('die_cuts').upsert({
    id: die.id,
    ancho: die.ancho,
    largo: die.largo,
    carreras: die.carreras,
    forma: die.forma,
    gap: die.gap,
    radio: die.radio,
    image_url: die.imageUrl
  });
  if (error) throw error;
};

export const bulkSaveDieCuts = async (dies: DieCut[]) => {
  const { error } = await supabase.from('die_cuts').upsert(dies.map(die => ({
    id: die.id,
    ancho: die.ancho,
    largo: die.largo,
    carreras: die.carreras,
    forma: die.forma,
    gap: die.gap,
    radio: die.radio,
    image_url: die.imageUrl
  })));
  if (error) throw error;
};

export const deleteDieCutFromSupabase = async (id: string) => {
  const { error } = await supabase.from('die_cuts').delete().eq('id', id);
  if (error) throw error;
};

interface InventoryRow {
  id: string;
  nombre: string;
  tipo: string;
  ancho: number;
  stock_metros: number;
  min_stock: number;
  color_hex?: string;
}

// --- Inventory ---
export const getInventory = (callback: (items: InventoryItem[]) => void) => {
  supabase.from('inventory').select('*').then(({ data }) => {
    if (data) callback((data as InventoryRow[]).map((i) => ({
      id: i.id,
      codigo: i.id,
      nombre: i.nombre,
      tipo: i.tipo as InventoryItem['tipo'],
      ancho: i.ancho,
      stockMetros: i.stock_metros,
      minStock: i.min_stock,
      colorHex: i.color_hex
    })));
  });

  const sub = supabase.channel('inv_changes').on('postgres_changes', { event: '*', table: 'inventory' }, () => {
    supabase.from('inventory').select('*').then(({ data }) => { 
      if (data) callback((data as InventoryRow[]).map((i) => ({
        id: i.id,
        codigo: i.id,
        nombre: i.nombre,
        tipo: i.tipo as InventoryItem['tipo'],
        ancho: i.ancho,
        stockMetros: i.stock_metros,
        minStock: i.min_stock,
        colorHex: i.color_hex
      }))); 
    });
  }).subscribe();
  return () => supabase.removeChannel(sub);
};

export const saveInventoryItemToSupabase = async (item: InventoryItem) => {
  const { error } = await supabase.from('inventory').upsert({
    id: item.id,
    nombre: item.nombre,
    tipo: item.tipo,
    ancho: item.ancho,
    stock_metros: item.stockMetros,
    min_stock: item.minStock,
    color_hex: item.colorHex
  });
  if (error) throw error;
};

export const bulkSaveInventoryItems = async (items: InventoryItem[]) => {
  const { error } = await supabase.from('inventory').upsert(items.map(item => ({
    id: item.id,
    nombre: item.nombre,
    tipo: item.tipo,
    ancho: item.ancho,
    stock_metros: item.stockMetros,
    min_stock: item.minStock,
    color_hex: item.colorHex
  })));
  if (error) throw error;
};

interface JumboPresetRow {
  id: string;
  material_code: string;
  default_width: number;
  default_length: number;
}

// --- Jumbo Presets ---
export const getJumboPresets = (callback: (presets: JumboPreset[]) => void) => {
  supabase.from('jumbo_presets').select('*').then(({ data }) => {
    if (data) callback((data as JumboPresetRow[]).map((p) => ({
      id: p.id,
      materialCode: p.material_code,
      defaultWidth: p.default_width,
      defaultLength: p.default_length
    })));
  });

  const sub = supabase.channel('jumbo_changes').on('postgres_changes', { event: '*', table: 'jumbo_presets' }, () => {
    supabase.from('jumbo_presets').select('*').then(({ data }) => { 
      if (data) callback((data as JumboPresetRow[]).map((p) => ({
        id: p.id,
        materialCode: p.material_code,
        defaultWidth: p.default_width,
        defaultLength: p.default_length
      }))); 
    });
  }).subscribe();
  return () => supabase.removeChannel(sub);
};

export const saveJumboPresetToSupabase = async (preset: JumboPreset) => {
  const { error } = await supabase.from('jumbo_presets').upsert({
    material_code: preset.materialCode,
    default_width: preset.defaultWidth,
    default_length: preset.defaultLength
  }, { onConflict: 'material_code' });
  if (error) throw error;
};

export const deleteJumboPreset = async (materialCode: string) => {
  const { error } = await supabase.from('jumbo_presets').delete().eq('material_code', materialCode);
  if (error) throw error;
};

// --- System Config ---
export const getSystemConfigFromSupabase = async (): Promise<{ fieldConfig: FieldConfig, customLists: Record<string, string[]> } | null> => {
  const { data, error } = await supabase.from('system_config').select('*').eq('id', 'global_config').single();
  if (error) return null;
  return {
    fieldConfig: data.field_config,
    customLists: data.custom_lists
  };
};

export const saveSystemConfigToSupabase = async (config: { fieldConfig: FieldConfig, customLists: Record<string, string[]> }) => {
  const { error } = await supabase.from('system_config').upsert({ 
    id: 'global_config', 
    field_config: config.fieldConfig,
    custom_lists: config.customLists
  });
  if (error) throw error;
};

interface QuoteRow {
  id: string;
  data: Quote;
  fecha_solicitud: string;
  vendedor_id: string;
  cliente_nombre: string;
  estado: string;
}

// --- Quotes ---
export const getQuotes = (callback: (quotes: Quote[]) => void) => {
  // Carga inicial
  supabase
    .from('quotes')
    .select('*')
    .order('fecha_solicitud', { ascending: false })
    .then(({ data, error }) => {
      if (error) {
        console.error('Error fetching quotes:', error);
        return;
      }
      const quotes = (data as QuoteRow[] || []).map(row => ({
        ...row.data,
        id_supabase: row.id // Guardar el UUID de la tabla en id_supabase
      } as Quote));
      callback(quotes);
    });

  // Suscripción en tiempo real
  const subscription = supabase
    .channel('quotes_changes')
    .on('postgres_changes', { event: '*', table: 'quotes' }, () => {
      supabase
        .from('quotes')
        .select('*')
        .order('fecha_solicitud', { ascending: false })
        .then(({ data }) => {
          if (data) {
            const quotes = (data as QuoteRow[]).map(row => ({
              ...row.data,
              id_supabase: row.id
            } as Quote));
            callback(quotes);
          }
        });
    })
    .subscribe();

  return () => {
    supabase.removeChannel(subscription);
  };
};

export const saveQuote = async (quote: Quote) => {
  try {
    const quoteData = {
      data: quote,
      fecha_solicitud: quote.fechaSolicitud,
      vendedor_id: quote.vendedorId,
      cliente_nombre: quote.cliente,
      estado: quote.estado
    };

    if (quote.id_supabase) { // Si ya tiene un ID de Supabase
      const { error } = await supabase
        .from('quotes')
        .update(quoteData)
        .eq('id', quote.id_supabase);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('quotes')
        .insert([quoteData]);
      if (error) throw error;
    }
  } catch (error) {
    console.error('Error saving quote:', error);
    throw error;
  }
};
