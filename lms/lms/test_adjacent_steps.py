"""Regression checks for review navigation versus resume navigation (no writes)."""
from unittest.mock import patch
import frappe
from lms.lms.learning_path import next_step


def run_checks():
    nodes=[{'lesson':'old','number':'1-1','block_id':None,'kind':'material','complete':True,'locked':False},
           {'lesson':'old','number':'1-1','block_id':'lab','kind':'lab','complete':True,'locked':False},
           {'lesson':'new','number':'1-2','block_id':None,'kind':'material','complete':False,'locked':False},
           {'lesson':'new','number':'1-2','block_id':'quiz','kind':'quiz','complete':False,'locked':True}]
    with patch('lms.lms.utils.get_membership',return_value=True),patch('lms.lms.utils.can_modify_course',return_value=False),patch('lms.lms.learning_path.course_path',return_value=nodes):
        assert next_step('course','old')['block_id']=='lab'
        assert next_step('course','old','lab')['lesson']=='new'
        for kind in ('task','lab','quiz'):
            nodes[1]['kind']=kind
            if kind=='task':assert next_step('course','old')['lesson']=='new'
            else:assert next_step('course','old')['block_id']=='lab'
            assert next_step('course','old','lab')['lesson']=='new'
            nodes[1]['complete']=False
            assert next_step('course','old')['block_id']=='lab'
            try:next_step('course','old','lab')
            except frappe.PermissionError:pass
            else:raise AssertionError('Unfinished activity must not be skipped')
            nodes[1]['complete']=True
        assert next_step('course')['lesson']=='new'
        try:next_step('course','new')
        except frappe.PermissionError:pass
        else:raise AssertionError('Incomplete current step must block advancement')
        nodes[2]['complete']=True
        try:next_step('course','new')
        except frappe.PermissionError:pass
        else:raise AssertionError('Locked next step must stay locked')
        nodes[3]['locked']=False;nodes[3]['complete']=True
        assert next_step('course','new','quiz') is None
    return {'passed':True,'checks':'completed inline tasks advance to next screen, lab and quiz keep adjacent order, unchanged resume, locked step denial, last step'}
