# Metal additive manufacturing: measured quality with an AI review loop

This is a composed benchmark scenario grounded in public domain sources.

A powder-bed fusion machine produces metal parts. Finished parts pass to dimensional metrology and a goods-quality inspection. The release decision sends accepted parts to packaging and rejected parts to the scrap bin. While the machine operates, process sensors send measurements to a telemetry collector and then to a labeled training dataset. An advisory defect model reads the dataset. Model evaluation compares its predictions with the goods-quality inspection results. A human operator reviews the evaluation and may authorize a revised setting in the machine control panel. The control panel applies that setting to a subsequent print. Show material movement separately from data and control; do not connect a model prediction directly to release or scrap.
