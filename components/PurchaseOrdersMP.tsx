
import React, { useState } from 'react';
import { ShoppingCartIcon, PlusIcon, SearchIcon, FilterIcon, DownloadIcon } from './IconComponents';

const PurchaseOrdersMP: React.FC = () => {
    const [searchTerm, setSearchTerm] = useState('');

    // Mock data for now as it's a "spin-off" module
    const mockOrders = [
        { id: 'OC-2026-001', date: '2026-03-01', provider: 'Sustratos S.A.', material: 'Ilustración 80g', qty: '5000m', status: 'Generada' },
        { id: 'OC-2026-002', date: '2026-03-02', provider: 'Ribbons & Co', material: 'Ribbon Wax/Resin', qty: '20 rolls', status: 'Enviada' },
        { id: 'OC-2026-003', date: '2026-03-04', provider: 'Papelera del Sur', material: 'Térmico Top', qty: '3000m', status: 'Recibida' },
    ];

    return (
        <div className="p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <ShoppingCartIcon className="h-7 w-7 text-orange-600" />
                        Órdenes de Compra MP
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                        Gestión independiente de adquisiciones de Materia Prima
                    </p>
                </div>
                
                <button className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-md font-bold shadow-sm transition-colors">
                    <PlusIcon className="h-5 w-5" />
                    Nueva Orden
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg border border-orange-100 dark:border-orange-800">
                    <p className="text-orange-600 dark:text-orange-400 text-xs font-bold uppercase tracking-wider">Pendientes</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-white">12</p>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
                    <p className="text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wider">En Tránsito</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-white">5</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-100 dark:border-green-800">
                    <p className="text-green-600 dark:text-green-400 text-xs font-bold uppercase tracking-wider">Recibidas (Mes)</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-white">28</p>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="relative flex-grow">
                    <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input 
                        type="text" 
                        placeholder="Buscar por OC, proveedor o material..."
                        className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-orange-500 outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <button className="flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">
                    <FilterIcon className="h-5 w-5 text-gray-500" />
                    Filtros
                </button>
                <button className="flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">
                    <DownloadIcon className="h-5 w-5 text-gray-500" />
                    Exportar
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                            <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase">ID Orden</th>
                            <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase">Fecha</th>
                            <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase">Proveedor</th>
                            <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase">Material</th>
                            <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase">Cantidad</th>
                            <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase">Estado</th>
                            <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {mockOrders.map((order) => (
                            <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                <td className="px-4 py-4 font-mono text-sm font-bold text-orange-600">{order.id}</td>
                                <td className="px-4 py-4 text-sm">{order.date}</td>
                                <td className="px-4 py-4 text-sm font-medium">{order.provider}</td>
                                <td className="px-4 py-4 text-sm">{order.material}</td>
                                <td className="px-4 py-4 text-sm">{order.qty}</td>
                                <td className="px-4 py-4">
                                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                                        order.status === 'Generada' ? 'bg-gray-100 text-gray-600' :
                                        order.status === 'Enviada' ? 'bg-blue-100 text-blue-600' :
                                        'bg-green-100 text-green-600'
                                    }`}>
                                        {order.status}
                                    </span>
                                </td>
                                <td className="px-4 py-4 text-right">
                                    <button className="text-xs font-bold text-orange-600 hover:underline">Ver Detalle</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            <div className="mt-12 p-6 bg-gray-50 dark:bg-gray-900/30 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-center">
                <ShoppingCartIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Módulo en Desarrollo</h3>
                <p className="text-gray-500 max-w-md mx-auto mt-2 text-sm">
                    Este es el esqueleto del nuevo módulo de Órdenes de Compra de Materia Prima. 
                    Aquí podrás gestionar proveedores, pedidos de bobinas, ribbons y más de forma independiente.
                </p>
            </div>
        </div>
    );
};

export default PurchaseOrdersMP;
