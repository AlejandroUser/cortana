"""Comprobación focalizada del contrato del comparador, con voz simulada."""
import importlib.util
from pathlib import Path
import sys
import unittest

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('compare_dora',Path(__file__).with_name('compare-dora.py'))
c=importlib.util.module_from_spec(spec); spec.loader.exec_module(c)

class Checks(unittest.TestCase):
    def test_decimal_and_time_not_split(self):
        text='A las 7:05 p. m. del 23: 4,7 kΩ. Después, termina.'
        self.assertEqual([x[0] for x in c.segments(text)],
                         ['A las 7:05 p. m. del 23: 4,7 kΩ.','Después, termina.'])

    def test_verbalization_preserves_negation_and_unknown(self):
        text='No son quince: son cincuenta. 4,7 kΩ; 2,5 mA. 99 W.'
        self.assertEqual(c.verbalize(text),'No son quince: son cincuenta. cuatro coma siete kiloohmios; dos coma cinco miliamperios. 99 W.')

    def test_empty_never_calls_model(self):
        class Forbidden:
            def create(self,*args,**kwargs): raise AssertionError('No sintetizar vacío')
        samples,info=c.render(Forbidden(),' \n\n ','control')
        self.assertIsNone(samples); self.assertTrue(info['skipped_empty']); self.assertEqual(info['calls'],0)

    def test_tail_and_block_pauses_no_crop(self):
        import numpy as np
        class Tokenizer:
            def phonemize(self,*args): return 'abc'
            def tokenize(self,*args,**kwargs): return [1,2,3]
        class Fake:
            tokenizer=Tokenizer()
            def create(self,*args,**kwargs): return np.ones(2400,dtype=np.float32)*.1,24000
        audio,info=c.render(Fake(),'Hola. Bien.\n\nFin.','control')
        self.assertEqual(info['calls'],3)
        self.assertEqual(len(audio),round(24000*(.3+.42+1.2+.65)))
        self.assertEqual(info['segments'][-1]['pause_added_s'],1.2)
        self.assertGreaterEqual(info['trailing_quiet_ms'],650)

if __name__=='__main__': unittest.main()
