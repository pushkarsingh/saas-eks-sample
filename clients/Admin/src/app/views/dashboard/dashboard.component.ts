/*
 * Copyright 2020 Amazon.com, Inc. or its affiliates. All Rights Reserved.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify,
 * merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
 * PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import { Component, OnInit } from '@angular/core';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { TenantService } from '../../tenants/tenant.service';

// CoreUI brand colors (formerly read via getStyle('--info') etc.)
const brandInfo = '#3399ff';
const brandSuccess = '#2eb85c';
const brandDanger = '#e55353';

function hexToRgba(hex: string, opacity: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.substring(0, 2), 16);
  const g = parseInt(value.substring(2, 4), 16);
  const b = parseInt(value.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity / 100})`;
}

interface DataSet {
  label: string;
  data: number[];
  backgroundColor?: string;
  borderColor?: string;
  fill?: boolean;
}
interface ChartInfo {
  tenantId: string;
  dataSet: DataSet[];
  totalOrders: number;
}

@Component({
  templateUrl: 'dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  constructor(private tenantSvc: TenantService) {}

  data: ChartInfo[] = [];
  radioModel: string = 'Month';

  public lineChart2Labels: string[] = ['January', 'February', 'March', 'April', 'May', 'June', 'July'];
  public lineChart2Options: ChartConfiguration<'line'>['options'] = {
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: false }
    },
    scales: {
      x: {
        grid: { color: 'transparent' },
        ticks: { color: 'transparent', font: { size: 2 } }
      },
      y: {
        display: false,
        min: 1 - 5,
        max: 50 + 5
      }
    },
    elements: {
      line: { tension: 0.4, borderWidth: 1 },
      point: { radius: 4, hitRadius: 10, hoverRadius: 4 }
    }
  };
  public lineChart2Legend = false;
  public lineChart2Type: ChartType = 'line';

  // mainChart
  public mainChartElements = 27;
  public mainChartData1: Array<number> = [];
  public mainChartData2: Array<number> = [];
  public mainChartData3: Array<number> = [];

  public mainChartData: ChartData<'line'>['datasets'] = [
    {
      data: this.mainChartData1,
      label: 'Current',
      backgroundColor: hexToRgba(brandInfo, 10),
      borderColor: brandInfo,
      pointHoverBackgroundColor: '#fff',
      fill: true
    },
    {
      data: this.mainChartData2,
      label: 'Previous',
      backgroundColor: 'transparent',
      borderColor: brandSuccess,
      pointHoverBackgroundColor: '#fff'
    },
    {
      data: this.mainChartData3,
      label: 'BEP',
      backgroundColor: 'transparent',
      borderColor: brandDanger,
      pointHoverBackgroundColor: '#fff',
      borderWidth: 1,
      borderDash: [8, 5]
    }
  ];
  /* tslint:disable:max-line-length */
  public mainChartLabels: string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Thursday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  /* tslint:enable:max-line-length */
  public mainChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: true,
        intersect: true,
        mode: 'index',
        position: 'nearest'
      }
    },
    scales: {
      x: {
        grid: { drawOnChartArea: false }
      },
      y: {
        beginAtZero: true,
        max: 250,
        ticks: {
          maxTicksLimit: 5,
          stepSize: Math.ceil(250 / 5)
        }
      }
    },
    elements: {
      line: { borderWidth: 2 },
      point: {
        radius: 0,
        hitRadius: 10,
        hoverRadius: 4,
        hoverBorderWidth: 3
      }
    }
  };
  public mainChartLegend = false;
  public mainChartType: ChartType = 'line';

  public random(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1) + min);
  }

  ngOnInit(): void {
    // generate random values for mainChart
    this.tenantSvc.getTenants()
    .subscribe(val => {
      val.forEach(tenant => {
        const simulatedOrders = [];
        // simulate 7 months of orders
        for (let j = 0; j < 7; j++) {
          simulatedOrders.push(this.random(0, 50));
        }
        const dataSet: DataSet = {
          label: 'Monthly Orders',
          data: simulatedOrders,
          backgroundColor: brandInfo,
          borderColor: 'rgba(255,255,255,.55)',
          fill: true
        };
        this.data.push({
          tenantId: tenant.tenantId,
          dataSet: [dataSet],
          totalOrders: simulatedOrders.reduce((a, b) => a + b, 0)
        });
      });
    });

    for (let i = 0; i <= this.mainChartElements; i++) {
      this.mainChartData1.push(this.random(50, 200));
      this.mainChartData2.push(this.random(80, 100));
      this.mainChartData3.push(65);
    }
  }
}
