// The made-up example files from the supply chain agent's examples folder.
const EXAMPLES = {
  quotes: `supplier,quote_date,drawing_rev,price,currency,price_per,min_qty,lead_time,tooling_usd,freight_each_usd,duty_pct
Alder Machining,2027-01-04,B,4.20,USD,1,1,28 days,0,0.10,0
Birch Precision,2027-01-06,B,25.00,CNY,1,1,30 business days,0,,
Cedar Metalworks,2027-01-05,B,36.00,USD,10,10,5 weeks,0,0.15,0
Dogwood Parts,2027-01-07,B,4.60,USD,1,500,4 weeks,0,0.10,0
Dogwood Parts,2027-01-07,B,3.10,USD,1,5000,4 weeks,0,0.10,0
Elm Fabrication,2026-10-02,B,3.30,USD,1,1,4 weeks,0,0.12,0
Elm Fabrication,2027-01-05,B,3.95,USD,1,1,4 weeks,0,0.12,0
Fir Tool & Die,2027-01-08,B,3.20,USD,1,1,,600,0.10,0
"Fir Tool and Die, Inc.",2027-01-08,B,3.20,USD,1,1,,600,0.10,0
Grove Stamping,2027-01-05,A,2.95,USD,1,1,3 weeks,0,0.10,0`,
  shortages: `part,supplier,on_hand,weekly_use,next_delivery,confirmed,approved_sources,weekly_revenue_at_risk
MOTOR-04,Larch Motion,30,20,2027-02-01,yes,1,90000
CABLE-07,Hazel Cable,120,40,2027-01-18,no,2,40000
BOARD-12,Maple Circuits,15,10,,no,2,120000
GEAR-03,Iris Gears,200,20,2027-01-25,yes,1,60000
SENSOR-08,Nettle Sensors,,15,2027-01-20,yes,1,30000`,
  suppliers: `id,supplier,type,issue,raised_by,waiting_on,opened,due,last_update,level,stops_work,value_usd,status
I-01,Larch Motion,shortage,MOTOR-04 shipment has moved twice,Production,Supplier,2027-01-04,2027-01-14,2027-01-15,2,yes,90000,open
I-02,Larch Motion,invoice,Invoice 5521 on hold: price does not match the order,Supplier,Accounts Payable,2026-12-10,2027-01-08,2027-01-06,1,no,18400,open
I-03,Hazel Cable,shortage,CABLE-07 ship date not confirmed,Planning,Supplier,2027-01-11,,2027-01-11,1,no,40000,open
I-04,Maple Circuits,quality,BOARD-12 failed inspection: solder,Quality,Supplier,2027-01-06,2027-01-25,2027-01-07,1,no,12000,open
I-05,"Maple Circuits, Inc.",quality,BOARD-12 failed inspection: wrong label,Quality,Supplier,2026-11-02,2026-11-20,2026-11-19,1,no,3000,closed
I-06,Iris Gears,invoice,Invoice 880 waiting for a receipt,Supplier,,2027-01-12,2027-01-29,2027-01-15,1,no,6200,open
I-07,Cedar Metalworks,drawing,Supplier asks if a looser tolerance is acceptable,Supplier,Engineering,2027-01-05,2027-01-15,2027-01-14,1,no,0,open`,
  forecast: `part,supplier,weekly_demand,weekly_used_last_year,on_hand,on_order,lead_weeks,min_qty
MOTOR-04,Larch Motion,20,18,30,100,12,50
BRACKET-01,Cedar Metalworks,10,10,260,0,5,100
CABLE-07,Hazel Cable,40,12,400,200,8,200
BOARD-12,Maple Circuits,10,9,15,0,,100
GEAR-03,Iris Gears,20,20,200,300,6,25
SCREW-09,Kelp Hardware,,1500,8000,0,3,5000`,
  variance: `part,supplier,qty,standard,paid,last_paid,usual_qty
BRACKET-01,Cedar Metalworks,500,3.20,3.60,3.25,500
CABLE-07,Hazel Cable,40,12.00,15.50,12.00,200
GEAR-03,Iris Gears,60,85.00,92.00,92.00,60
PLATE-11,Alder Machining,300,8.00,7.60,8.00,300
FAN-02,Juniper Electronics,100,0,6.10,6.10,100
SCREW-09,Kelp Hardware,2000,0.05,0.05,0.05,2000`,
  savings: `id,project,type,old_price,new_price,yearly_qty,received_qty
S-101,Bracket moved to new supplier,cut,4.20,3.60,500,200
S-101,Bracket resourcing,cut,4.20,3.60,500,200
S-102,Cable supplier change,cut,10.00,11.00,200,200
S-103,Carton increase held to 1% instead of 6%,avoided,2.12,2.02,10000,2500`,
};
