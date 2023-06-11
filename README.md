# LDAP filter analyzer
This project is a simple tool for easily visualizing large LDAP filters.
Hovering parts of the analyzed result highlights where they were extracted from.

[See it live here.](https://piellardj.github.io/ldap-filter-analyzer)

[![Donate](https://raw.githubusercontent.com/piellardj/piellardj.github.io/master/images/readme/donate-paypal.svg)](https://www.paypal.com/donate/?hosted_button_id=AF7H7GEJTL95E)

## Description

The input string is analyzed by a scannerless parser: it performs lexing and parsing at once.
It uses a factory pattern for building nodes in memory as it scans the input.

