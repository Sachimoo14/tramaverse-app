"""Leaderboard regression checks; no persistent database mutations."""
import frappe
from unittest.mock import patch
from datetime import datetime
from lms.lms.participant_rank import get_rank, _positions, _scores


def run_checks():
    previous=frappe.session.user
    try:
        frappe.set_user('peserta.demo@example.com')
        results=[]
        for period in ('week','month','all'):
            for scope in ('cohort','all'):
                data=get_rank(period,scope)
                assert data['period']==period and data['scope']==scope
                assert all(set(r).isdisjoint({'member','email','answer'}) for r in data['rows'])
                assert all(r['points']>=0 for r in data['rows'])
                assert [r['points'] for r in data['rows'][:100]]==sorted([r['points'] for r in data['rows'][:100]],reverse=True)
                results.append({'period':period,'scope':scope,'total':data['total']})
        ties=_positions([{'member':'b','name':'B','points':3},{'member':'a','name':'A','points':3},{'member':'c','name':'C','points':1}])
        assert [r['rank'] for r in ties]==[1,1,3]
        # Duplicate lesson writes and quiz retries must not inflate points.
        fixtures=[
            [frappe._dict(member='a',lesson='l',creation='2026-01-01')]*2,
            [frappe._dict(member='a',assignment='t',status='Not Graded',answer='Answer',assignment_attachment='')]*2,
            [frappe._dict(name='q1',member='a',quiz='quiz'),frappe._dict(name='q2',member='a',quiz='quiz')],
            [frappe._dict(parent='q1',question='one'),frappe._dict(parent='q2',question='one'),frappe._dict(parent='q2',question='two')],
        ]
        with patch('lms.lms.participant_rank.frappe.get_all',side_effect=fixtures):
            assert _scores(['a'],None,datetime(2026,2,1))['a']==172
        frappe.set_user('Guest')
        try:get_rank()
        except frappe.PermissionError:pass
        else:raise AssertionError('Guest denied')
        return {'passed':True,'filters':results,'checks':'native points, ordering, tied ranks, privacy fields, guest denial'}
    finally:frappe.set_user(previous)
