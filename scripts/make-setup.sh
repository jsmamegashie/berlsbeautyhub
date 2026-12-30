#!/bin/sh
# joins the database files into the one file people paste into Supabase
cd "$(dirname "$0")/../supabase" && { cat 00_head.sql 01_schema.sql; echo; cat 02_starting_menu.sql; echo; echo "insert into staff(name,email,role,bookable) values ('Salon owner', lower(trim(current_setting('berls.owner'))), 'admin', false);"; } > setup.sql
