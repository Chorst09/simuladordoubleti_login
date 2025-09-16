import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface PABXResult {
  setup: number;
  baseMonthly: number;
  deviceRentalCost: number;
  aiAgentCost: number;
  totalMonthly: number;
}

interface SIPResult {
  setup: number;
  monthly: number;
}

interface DRETableProps {
  monthlyRevenue: number;
  totalCosts: number;
  commissionVendedor: number;
  commissionDiretor: number;
  commissionParceiro: number;
  pabxResult: PABXResult | null;
  sipResult: SIPResult | null;
  contractDuration: number;
}

export const DRETable: React.FC<DRETableProps> = ({
  monthlyRevenue: propMonthlyRevenue,
  totalCosts: propTotalCosts,
  commissionVendedor,
  commissionDiretor,
  commissionParceiro,
  pabxResult,
  sipResult,
  contractDuration
}) => {
  // Estado para controlar edição de impostos
  const [isEditingTaxes, setIsEditingTaxes] = useState<boolean>(false);
  
  // Estados para as alíquotas de impostos editáveis
  const [editableTaxRates, setEditableTaxRates] = useState({
    pis: 1.65,
    cofins: 7.60,
    csll: 9.00,
    irpj: 0.00
  });

  // Função para formatar percentual com 2 casas decimais
  const formatPercentage = (value: number): string => {
    return value.toFixed(2).padStart(5, '0');
  };

  // Função para lidar com mudanças nas alíquotas de impostos
  const handleEditableTaxRateChange = (taxType: keyof typeof editableTaxRates, value: number) => {
    setEditableTaxRates(prev => ({
      ...prev,
      [taxType]: value
    }));
  };
  // Calculate actual monthly revenue from PABX and SIP results
  const calculateMonthlyRevenue = () => {
    let revenue = 0;
    
    // Add PABX monthly revenue if available
    if (pabxResult) {
      revenue += pabxResult.totalMonthly || 0;
    }
    
    // Add SIP monthly revenue if available
    if (sipResult) {
      revenue += sipResult.monthly || 0;
    }
    
    return revenue > 0 ? revenue : propMonthlyRevenue;
  };
  
  // Calculate total costs including setup and monthly fees
  const calculateTotalCosts = () => {
    let costs = 0;
    
    // Add PABX costs if available
    if (pabxResult) {
      // Amortize setup cost over contract duration
      const pabxSetupCost = contractDuration > 0 ? (pabxResult.setup || 0) / contractDuration : 0;
      costs += (pabxResult.baseMonthly || 0) + (pabxResult.deviceRentalCost || 0) + pabxSetupCost;
    }
    
    // Add SIP costs if available
    if (sipResult) {
      // Amortize setup cost over contract duration
      const sipSetupCost = contractDuration > 0 ? (sipResult.setup || 0) / contractDuration : 0;
      costs += (sipResult.monthly || 0) + sipSetupCost;
    }
    
    return costs > 0 ? costs : propTotalCosts;
  };
  
  // Calculate values
  const monthlyRevenue = calculateMonthlyRevenue();
  const totalCosts = calculateTotalCosts();
  // Calculate fixed costs based on contract duration (amortized setup costs)
  const calculateFixedCosts = () => {
    if (!pabxResult && !sipResult) return 0;
    
    let totalSetup = 0;
    
    if (pabxResult) {
      totalSetup += pabxResult.setup;
    }
    
    if (sipResult) {
      totalSetup += sipResult.setup || 0;
    }
    
    // Amortize setup costs over the contract duration (in months)
    return totalSetup / (contractDuration || 24);
  };

  // Tax rates - usando as alíquotas editáveis
  const impostosReceita = {
    pis: editableTaxRates.pis,
    cofins: editableTaxRates.cofins,
    inss: 1.5,
    iss: 2,
    outros: 0
  };
  
  const impostosLucro = {
    csll: editableTaxRates.csll,
    irpj: editableTaxRates.irpj
  };
  
  // Calculate taxes on revenue
  const totalImpostosReceita = Object.values(impostosReceita).reduce((sum, rate) => sum + rate, 0);
  const valorImpostosReceita = (monthlyRevenue * totalImpostosReceita) / 100;
  
  // Calculate net revenue (after taxes on revenue)
  const receitaLiquida = monthlyRevenue - valorImpostosReceita;
  const receitaLiquidaPercentual = monthlyRevenue > 0 ? (receitaLiquida / monthlyRevenue) * 100 : 0;
  
  // Calculate commission amounts based on net revenue
  const comissaoVendedor = receitaLiquida * commissionVendedor;
  const comissaoDiretor = receitaLiquida * commissionDiretor;
  const comissaoParceiro = receitaLiquida * commissionParceiro;
  
  // Calculate total costs including commissions
  const custoTotal = totalCosts + comissaoVendedor + comissaoDiretor + comissaoParceiro;
  
  // Calculate gross profit (after costs and commissions)
  const lucroBruto = receitaLiquida - custoTotal;
  const lucroBrutoPercentual = monthlyRevenue > 0 ? (lucroBruto / monthlyRevenue) * 100 : 0;
  
  // Calculate fixed costs (amortized setup costs)
  const despesasFixas = calculateFixedCosts();
  
  // Calculate profit before taxes on profit
  const lucroAntesImpostos = lucroBruto - despesasFixas;
  const lucroAntesImpostosPercentual = monthlyRevenue > 0 ? (lucroAntesImpostos / monthlyRevenue) * 100 : 0;
  
  // Calculate taxes on profit (only if there's profit)
  const totalImpostosLucro = Object.values(impostosLucro).reduce((sum, rate) => sum + rate, 0);
  const valorImpostosLucro = lucroAntesImpostos > 0 ? (lucroAntesImpostos * totalImpostosLucro) / 100 : 0;
  
  // Calculate net profit
  const lucroLiquido = lucroAntesImpostos - valorImpostosLucro;
  const lucroLiquidoPercentual = monthlyRevenue > 0 ? (lucroLiquido / monthlyRevenue) * 100 : 0;

  // Debug log
  console.log('DRETable - Lucro Líquido:', lucroLiquido, 'Percentual:', lucroLiquidoPercentual);

  // Format number as Brazilian currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  // Format number as percentage
  const formatPercent = (value: number) => {
    return value.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }) + '%';
  };

  return (
    <div className="space-y-6">
      {/* Main DRE Table */}
      <Card className="border-slate-700">
        <CardHeader className="bg-slate-800 py-3">
          <CardTitle className="text-lg font-medium">Demonstrativo de Resultado do Exercício (DRE)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-700">
                <TableHead className="text-white w-2/3">Descrição</TableHead>
                <TableHead className="text-white text-right">Valor (R$)</TableHead>
                <TableHead className="text-white text-right">%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Receita Bruta */}
              <TableRow className="bg-blue-900/20">
                <TableCell className="font-medium">Receita Bruta</TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(monthlyRevenue)}
                </TableCell>
                <TableCell className="text-right font-medium">100,00%</TableCell>
              </TableRow>
              
              {/* Impostos sobre Receita */}
              <TableRow className="bg-red-900/20">
                <TableCell className="font-medium">(-) Impostos sobre Receita</TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(valorImpostosReceita)}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatPercent(totalImpostosReceita)}
                </TableCell>
              </TableRow>
              
              {Object.entries(impostosReceita).map(([key, value]) => {
                if (value === 0) return null;
                const label = key === 'pis' ? 'PIS' : 
                             key === 'cofins' ? 'COFINS' : 
                             key === 'inss' ? 'INSS' : 
                             key === 'iss' ? 'ISS' : 'Outros';
                
                return (
                  <TableRow key={key} className="bg-slate-800/30">
                    <TableCell className="pl-8">{label} ({formatPercent(value)})</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency((monthlyRevenue * value) / 100)}
                    </TableCell>
                    <TableCell className="text-right"></TableCell>
                  </TableRow>
                );
              })}
              
              {/* Receita Líquida */}
              <TableRow className="bg-green-900/20">
                <TableCell className="font-medium">(=) Receita Líquida</TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(receitaLiquida)}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatPercent(receitaLiquidaPercentual)}
                </TableCell>
              </TableRow>
              
              {/* Custos dos Produtos/Serviços */}
              <TableRow className="bg-slate-800/50">
                <TableCell className="pl-8">(-) Custos dos Produtos/Serviços</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(totalCosts)}
                </TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent((totalCosts / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              
              {/* Comissões */}
              <TableRow className="bg-slate-800/30">
                <TableCell className="pl-8">(-) Comissão Vendedor</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(comissaoVendedor)}
                </TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent((comissaoVendedor / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              
              <TableRow className="bg-slate-800/30">
                <TableCell className="pl-8">(-) Comissão Diretor</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(comissaoDiretor)}
                </TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent((comissaoDiretor / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              
              <TableRow className="bg-slate-800/30">
                <TableCell className="pl-8">(-) Comissão Parceiro</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(comissaoParceiro)}
                </TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent((comissaoParceiro / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              
              {/* Lucro Bruto */}
              <TableRow className="bg-green-900/20">
                <TableCell className="font-medium">(=) Lucro Bruto</TableCell>
                <TableCell className="text-right font-medium">{formatCurrency(lucroBruto)}</TableCell>
                <TableCell className="text-right font-medium">{formatPercent(lucroBrutoPercentual)}</TableCell>
              </TableRow>
              
              {/* Despesas Fixas */}
              <TableRow className="bg-slate-800/50">
                <TableCell className="pl-8">(-) Despesas Fixas (Setup / {contractDuration} meses)</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(despesasFixas)}
                </TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent((despesasFixas / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              
              {/* Lucro antes dos Impostos sobre Lucro */}
              <TableRow className="bg-blue-900/20">
                <TableCell className="font-medium">(=) Lucro antes dos Impostos</TableCell>
                <TableCell className="text-right font-medium">{formatCurrency(lucroAntesImpostos)}</TableCell>
                <TableCell className="text-right font-medium">{formatPercent(lucroAntesImpostosPercentual)}</TableCell>
              </TableRow>
              
              {/* Impostos sobre Lucro */}
              {valorImpostosLucro > 0 && (
                <>
                  <TableRow className="bg-red-900/20">
                    <TableCell className="font-medium">(-) Impostos sobre Lucro</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(valorImpostosLucro)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPercent(totalImpostosLucro)}
                    </TableCell>
                  </TableRow>
                  
                  {Object.entries(impostosLucro).map(([key, value]) => {
                    if (value === 0) return null;
                    const label = key === 'csll' ? 'CSLL' : 'IRPJ';
                    
                    return (
                      <TableRow key={key} className="bg-slate-800/30">
                        <TableCell className="pl-8">{label} ({formatPercent(value)})</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency((lucroAntesImpostos * value) / 100)}
                        </TableCell>
                        <TableCell className="text-right"></TableCell>
                      </TableRow>
                    );
                  })}
                </>
              )}
              
              {/* Lucro Líquido */}
              <TableRow className="bg-green-900/30">
                <TableCell className="font-bold text-lg">LUCRO LÍQUIDO</TableCell>
                <TableCell className={`text-right font-bold text-lg ${lucroLiquido >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatCurrency(lucroLiquido)}
                </TableCell>
                <TableCell className={`text-right font-bold ${lucroLiquido >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatPercent(lucroLiquidoPercentual)}
                </TableCell>
              </TableRow>
              
              {/* Métricas Adicionais */}
              <TableRow className="bg-slate-800/50">
                <TableCell className="font-medium">Balance</TableCell>
                <TableCell className={`text-right font-medium ${lucroLiquido >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatCurrency(lucroLiquido)}
                </TableCell>
                <TableCell className="text-right"></TableCell>
              </TableRow>
              
              <TableRow className="bg-slate-800/50">
                <TableCell className="font-medium">Rentabilidade %</TableCell>
                <TableCell className={`text-right font-medium ${lucroLiquidoPercentual >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatPercent(lucroLiquidoPercentual)}
                </TableCell>
                <TableCell className="text-right"></TableCell>
              </TableRow>
              
              <TableRow className="bg-slate-800/50">
                <TableCell className="font-medium">Lucratividade</TableCell>
                <TableCell className={`text-right font-medium ${lucroLiquidoPercentual >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatPercent(lucroLiquidoPercentual)}
                </TableCell>
                <TableCell className="text-right"></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Impostos Table */}
      <Card className="border-slate-700">
        <CardHeader className="bg-slate-800 py-3">
          <CardTitle className="text-lg font-medium">Impostos</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-700">
                <TableHead className="text-white w-2/3">Descrição</TableHead>
                <TableHead className="text-white text-right">%</TableHead>
                <TableHead className="text-white text-right">Valor (R$)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Impostos sobre Receita */}
              <TableRow className="bg-blue-900/20">
                <TableCell className="font-medium">Impostos sobre Receita</TableCell>
                <TableCell className="text-right font-medium">{formatPercent(totalImpostosReceita)}</TableCell>
                <TableCell className="text-right font-medium">{formatCurrency(valorImpostosReceita)}</TableCell>
              </TableRow>
              
              {Object.entries(impostosReceita).map(([key, value]) => {
                if (value === 0) return null;
                const label = key === 'pis' ? 'PIS' : 
                             key === 'cofins' ? 'COFINS' : 
                             key === 'inss' ? 'INSS' : 
                             key === 'iss' ? 'ISS' : 'Outros';
                
                return (
                  <TableRow key={key} className="hover:bg-slate-800/50">
                    <TableCell className="pl-8">{label}</TableCell>
                    <TableCell className="text-right">{formatPercent(value)}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency((monthlyRevenue * value) / 100)}
                    </TableCell>
                  </TableRow>
                );
              })}
              
              {/* Impostos sobre Lucro */}
              <TableRow className="bg-red-900/20">
                <TableCell className="font-medium">Impostos sobre Lucro</TableCell>
                <TableCell className="text-right font-medium">{formatPercent(totalImpostosLucro)}</TableCell>
                <TableCell className="text-right font-medium">{formatCurrency(valorImpostosLucro)}</TableCell>
              </TableRow>
              
              {Object.entries(impostosLucro).map(([key, value]) => {
                if (value === 0) return null;
                const label = key === 'csll' ? 'CSLL' : 'IRPJ';
                
                return (
                  <TableRow key={key} className="hover:bg-slate-800/50">
                    <TableCell className="pl-8">{label}</TableCell>
                    <TableCell className="text-right">{formatPercent(value)}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(lucroAntesImpostos > 0 ? (lucroAntesImpostos * value) / 100 : 0)}
                    </TableCell>
                  </TableRow>
                );
              })}
              
              {/* Total Impostos */}
              <TableRow className="bg-slate-800/50 font-medium">
                <TableCell>Total de Impostos</TableCell>
                <TableCell className="text-right">{formatPercent(totalImpostosReceita + totalImpostosLucro)}</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(valorImpostosReceita + valorImpostosLucro)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Precificação PABX/SIP */}
      <Card className="border-slate-700">
        <CardHeader className="bg-slate-800 py-3">
          <CardTitle className="text-lg font-medium">Precificação PABX/SIP</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-700">
                <TableHead className="text-white w-2/3">Descrição</TableHead>
                <TableHead className="text-white text-right">Valor (R$)</TableHead>
                <TableHead className="text-white text-right">%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Custos dos Produtos/Serviços</TableCell>
                <TableCell className="text-right">{formatCurrency(totalCosts)}</TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent((totalCosts / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              <TableRow className="bg-slate-800/50">
                <TableCell className="pl-8">(+) Comissões</TableCell>
                <TableCell className="text-right">{formatCurrency(comissaoVendedor + comissaoDiretor + comissaoParceiro)}</TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent(((comissaoVendedor + comissaoDiretor + comissaoParceiro) / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              <TableRow className="bg-slate-800/30">
                <TableCell className="pl-8">(+) Despesas Fixas</TableCell>
                <TableCell className="text-right">{formatCurrency(despesasFixas)}</TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent((despesasFixas / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              <TableRow className="bg-slate-800/30">
                <TableCell className="pl-8">(+) Impostos</TableCell>
                <TableCell className="text-right">{formatCurrency(valorImpostosReceita + valorImpostosLucro)}</TableCell>
                <TableCell className="text-right">
                  {monthlyRevenue > 0 ? formatPercent(((valorImpostosReceita + valorImpostosLucro) / monthlyRevenue) * 100) : '0,00%'}
                </TableCell>
              </TableRow>
              <TableRow className="bg-slate-800/30">
                <TableCell className="pl-8">(+) Margem de Lucro Desejada</TableCell>
                <TableCell className="text-right">{formatCurrency(lucroLiquido)}</TableCell>
                <TableCell className="text-right">{formatPercent(lucroLiquidoPercentual)}</TableCell>
              </TableRow>
              <TableRow className="bg-green-900/20 font-medium">
                <TableCell>Preço de Venda Sugerido</TableCell>
                <TableCell className="text-right">{formatCurrency(monthlyRevenue)}</TableCell>
                <TableCell className="text-right">100,00%</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Tabela de Impostos Editável */}
      <Card className="bg-slate-900/80 border-slate-800 text-white">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="flex items-center">
                <div className="w-4 h-4 bg-yellow-500 mr-2"></div>
                Tabela de Impostos
              </CardTitle>
              <CardDescription>Configure as alíquotas de impostos</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditingTaxes(!isEditingTaxes)}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              {isEditingTaxes ? 'Salvar' : 'Editar'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">PIS (%)</label>
              <Input
                type="number"
                step="0.01"
                value={formatPercentage(editableTaxRates.pis)}
                onChange={(e) => handleEditableTaxRateChange('pis', parseFloat(e.target.value))}
                disabled={!isEditingTaxes}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Cofins (%)</label>
              <Input
                type="number"
                step="0.01"
                value={formatPercentage(editableTaxRates.cofins)}
                onChange={(e) => handleEditableTaxRateChange('cofins', parseFloat(e.target.value))}
                disabled={!isEditingTaxes}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">CSLL (%)</label>
              <Input
                type="number"
                step="0.01"
                value={formatPercentage(editableTaxRates.csll)}
                onChange={(e) => handleEditableTaxRateChange('csll', parseFloat(e.target.value))}
                disabled={!isEditingTaxes}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">IRPJ (%)</label>
              <Input
                type="number"
                step="0.01"
                value={formatPercentage(editableTaxRates.irpj)}
                onChange={(e) => handleEditableTaxRateChange('irpj', parseFloat(e.target.value))}
                disabled={!isEditingTaxes}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lucro Líquido */}
      <div className="text-right">
        <div className="inline-block bg-green-900/30 p-4 rounded-lg">
          <div className="text-sm text-slate-300">Lucro Líquido</div>
          <div className="text-2xl font-bold">{formatCurrency(lucroLiquido)}</div>
          <div className="text-sm">{formatPercent(lucroLiquidoPercentual)}</div>
        </div>
      </div>


    </div>
  );
};

export default DRETable;
