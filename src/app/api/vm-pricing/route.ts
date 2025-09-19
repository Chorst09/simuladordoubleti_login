import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';
import jwt from 'jsonwebtoken';

// Database connection
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'simuladores_db',
  password: process.env.DB_PASSWORD || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
});

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Verify JWT token
function verifyToken(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch (error) {
    return null;
  }
}

// Create table if it doesn't exist
async function ensureTableExists() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS vm_pricing_settings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        markup DECIMAL(10,2) DEFAULT 0,
        commission_percentage DECIMAL(5,2) DEFAULT 0,
        setup_fee DECIMAL(10,2) DEFAULT 0,
        management_and_support_cost DECIMAL(10,2) DEFAULT 0,
        vcpu_windows_cost DECIMAL(10,2) DEFAULT 0,
        vcpu_linux_cost DECIMAL(10,2) DEFAULT 0,
        ram_cost DECIMAL(10,2) DEFAULT 0,
        hdd_sas_cost DECIMAL(10,2) DEFAULT 0,
        ssd_performance_cost DECIMAL(10,2) DEFAULT 0,
        nvme_cost DECIMAL(10,2) DEFAULT 0,
        network_1gbps_cost DECIMAL(10,2) DEFAULT 0,
        network_10gbps_cost DECIMAL(10,2) DEFAULT 0,
        windows_server_cost DECIMAL(10,2) DEFAULT 0,
        windows_10_pro_cost DECIMAL(10,2) DEFAULT 0,
        ubuntu_cost DECIMAL(10,2) DEFAULT 0,
        centos_cost DECIMAL(10,2) DEFAULT 0,
        debian_cost DECIMAL(10,2) DEFAULT 0,
        rocky_linux_cost DECIMAL(10,2) DEFAULT 0,
        backup_cost_per_gb DECIMAL(10,2) DEFAULT 0,
        additional_ip_cost DECIMAL(10,2) DEFAULT 0,
        snapshot_cost DECIMAL(10,2) DEFAULT 0,
        vpn_site_to_site_cost DECIMAL(10,2) DEFAULT 0,
        contract_discounts JSONB DEFAULT '{}',
        tax_regime VARCHAR(50) DEFAULT 'simples',
        pis_cofins DECIMAL(5,2) DEFAULT 0,
        iss DECIMAL(5,2) DEFAULT 0,
        csll_ir DECIMAL(5,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id)
      );
    `);
  } finally {
    client.release();
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Token de autorização necessário' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Token inválido' },
        { status: 401 }
      );
    }

    const userId = decoded.uid;
    const settings = await request.json();

    // Ensure table exists
    await ensureTableExists();

    const client = await pool.connect();
    try {
      // Insert or update pricing settings
      const query = `
        INSERT INTO vm_pricing_settings (
          user_id, markup, commission_percentage, setup_fee, management_and_support_cost,
          vcpu_windows_cost, vcpu_linux_cost, ram_cost, hdd_sas_cost, ssd_performance_cost,
          nvme_cost, network_1gbps_cost, network_10gbps_cost, windows_server_cost,
          windows_10_pro_cost, ubuntu_cost, centos_cost, debian_cost, rocky_linux_cost,
          backup_cost_per_gb, additional_ip_cost, snapshot_cost, vpn_site_to_site_cost,
          contract_discounts, tax_regime, pis_cofins, iss, csll_ir, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19,
          $20, $21, $22, $23, $24, $25, $26, $27, $28, CURRENT_TIMESTAMP
        )
        ON CONFLICT (user_id) 
        DO UPDATE SET
          markup = EXCLUDED.markup,
          commission_percentage = EXCLUDED.commission_percentage,
          setup_fee = EXCLUDED.setup_fee,
          management_and_support_cost = EXCLUDED.management_and_support_cost,
          vcpu_windows_cost = EXCLUDED.vcpu_windows_cost,
          vcpu_linux_cost = EXCLUDED.vcpu_linux_cost,
          ram_cost = EXCLUDED.ram_cost,
          hdd_sas_cost = EXCLUDED.hdd_sas_cost,
          ssd_performance_cost = EXCLUDED.ssd_performance_cost,
          nvme_cost = EXCLUDED.nvme_cost,
          network_1gbps_cost = EXCLUDED.network_1gbps_cost,
          network_10gbps_cost = EXCLUDED.network_10gbps_cost,
          windows_server_cost = EXCLUDED.windows_server_cost,
          windows_10_pro_cost = EXCLUDED.windows_10_pro_cost,
          ubuntu_cost = EXCLUDED.ubuntu_cost,
          centos_cost = EXCLUDED.centos_cost,
          debian_cost = EXCLUDED.debian_cost,
          rocky_linux_cost = EXCLUDED.rocky_linux_cost,
          backup_cost_per_gb = EXCLUDED.backup_cost_per_gb,
          additional_ip_cost = EXCLUDED.additional_ip_cost,
          snapshot_cost = EXCLUDED.snapshot_cost,
          vpn_site_to_site_cost = EXCLUDED.vpn_site_to_site_cost,
          contract_discounts = EXCLUDED.contract_discounts,
          tax_regime = EXCLUDED.tax_regime,
          pis_cofins = EXCLUDED.pis_cofins,
          iss = EXCLUDED.iss,
          csll_ir = EXCLUDED.csll_ir,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *;
      `;

      const values = [
        userId,
        settings.markup || 0,
        settings.commissionPercentage || 0,
        settings.setupFee || 0,
        settings.managementAndSupportCost || 0,
        settings.vcpuWindowsCost || 0,
        settings.vcpuLinuxCost || 0,
        settings.ramCost || 0,
        settings.hddSasCost || 0,
        settings.ssdPerformanceCost || 0,
        settings.nvmeCost || 0,
        settings.network1GbpsCost || 0,
        settings.network10GbpsCost || 0,
        settings.windowsServerCost || 0,
        settings.windows10ProCost || 0,
        settings.ubuntuCost || 0,
        settings.centosCost || 0,
        settings.debianCost || 0,
        settings.rockyLinuxCost || 0,
        settings.backupCostPerGb || 0,
        settings.additionalIpCost || 0,
        settings.snapshotCost || 0,
        settings.vpnSiteToSiteCost || 0,
        JSON.stringify(settings.contractDiscounts || {}),
        settings.taxRegime || 'simples',
        settings.pisCofins || 0,
        settings.iss || 0,
        settings.csllIr || 0
      ];

      const result = await client.query(query, values);

      return NextResponse.json({
        success: true,
        message: 'Configurações salvas com sucesso!',
        data: result.rows[0]
      });

    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Error saving VM pricing settings:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Token de autorização necessário' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Token inválido' },
        { status: 401 }
      );
    }

    const userId = decoded.uid;

    // Ensure table exists
    await ensureTableExists();

    const client = await pool.connect();
    try {
      const query = 'SELECT * FROM vm_pricing_settings WHERE user_id = $1';
      const result = await client.query(query, [userId]);

      if (result.rows.length === 0) {
        return NextResponse.json({
          success: true,
          data: null
        });
      }

      return NextResponse.json({
        success: true,
        data: result.rows[0]
      });

    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Error fetching VM pricing settings:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}
